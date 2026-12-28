import { describe, expect, test } from 'bun:test'

import {
  createNpmRegistryClient,
  publishedPackageName,
  releaseNpmEnvironment,
  releaseRegistry,
} from './release-npm-registry'

describe('private package distribution', () => {
  test('scopes release artifacts and rejects foreign scopes', () => {
    expect(publishedPackageName('@thestralui/core')).toBe('@thestralui/core')
    for (const name of ['thestralui', 'create-thestralui', 'thestralui-loader']) {
      expect(publishedPackageName(name)).toBe(`@thestralui/${name}`)
    }
    expect(() => publishedPackageName('@other/core')).toThrow('Invalid')
  })

  test('accepts only the private registry and loopback test registries', () => {
    expect(releaseRegistry('https://npm.pkg.github.com/')).toBe(
      'https://npm.pkg.github.com'
    )
    expect(releaseRegistry('http://127.0.0.1:19700/')).toBe('http://127.0.0.1:19700')
    for (const url of [
      'https://registry.npmjs.org',
      'http://npm.pkg.github.com',
      'https://npm.pkg.github.com.example',
      'https://token@npm.pkg.github.com',
      'http://localhost:19700/path',
    ]) {
      expect(() => releaseRegistry(url)).toThrow('Release registry')
    }
  })

  test('configures npm auth for only the selected registry host', () => {
    const env = releaseNpmEnvironment({
      THESTRALUI_RELEASE_REGISTRY: 'http://127.0.0.1:19700',
      NODE_AUTH_TOKEN: 'test-token',
    })
    expect(env['npm_config_@thestralui:registry']).toBe('http://127.0.0.1:19700')
    expect(env['npm_config_//127.0.0.1:19700/:_authToken']).toBe('test-token')
    expect(env).not.toHaveProperty('npm_config_//npm.pkg.github.com/:_authToken')
  })
})

describe('npm registry release reads', () => {
  test('checks a scoped package version through the registry HTTP API', async () => {
    const requests: string[] = []
    const registry = createNpmRegistryClient(
      'https://registry.example.test',
      async (input) => {
        requests.push(String(input))
        return Response.json({ name: '@thestralui/core', version: '2.6.3' })
      }
    )

    expect(await registry.hasVersion('@thestralui/core', '2.6.3')).toBe(true)
    expect(requests).toEqual(['https://registry.example.test/%40thestralui%2Fcore/2.6.3'])
  })

  test('returns false for an unpublished version', async () => {
    const registry = createNpmRegistryClient(
      'https://registry.example.test/',
      async () => new Response('not found', { status: 404 })
    )

    expect(await registry.hasVersion('thestralui', '9.9.9')).toBe(false)
  })

  test('reads dist-tags without loading the package metadata document', async () => {
    const requests: string[] = []
    const registry = createNpmRegistryClient(
      'https://registry.example.test/',
      async (input) => {
        requests.push(String(input))
        return Response.json({ latest: '2.6.3', beta: '3.0.0-beta.4' })
      }
    )

    expect(await registry.getDistTag('@thestralui/core', 'beta')).toBe('3.0.0-beta.4')
    expect(await registry.getDistTag('@thestralui/core', 'latest')).toBe('2.6.3')
    expect(requests).toEqual([
      'https://registry.example.test/-/package/%40thestralui%2Fcore/dist-tags',
    ])
  })

  test('reports registry failures instead of treating them as unpublished', async () => {
    const registry = createNpmRegistryClient(
      'https://registry.example.test/',
      async () =>
        new Response('temporarily unavailable', {
          status: 503,
          statusText: 'Service Unavailable',
        })
    )

    await expect(registry.hasVersion('thestralui', '2.6.3')).rejects.toThrow(
      '503 Service Unavailable'
    )
  })
})
