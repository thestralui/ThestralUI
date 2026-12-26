import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { auditComponents, installConsumer } from './install'

test('a packed install rejects nested registry substitutions', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 'packed-install-test-'))
  try {
    const cwd = join(tmp, 'app')
    const source = join(tmp, 'package')
    await mkdir(cwd)
    await mkdir(source)
    await writeFile(
      join(cwd, '.npmrc'),
      'offline=true\nignore-scripts=true\nregistry=https://registry.invalid/\n@thestralui:registry=https://registry.invalid/\n'
    )
    const pack = async (name: string, version: string) => {
      await writeFile(
        join(source, 'package.json'),
        JSON.stringify({ name, version, license: 'MIT', main: 'index.js' })
      )
      await writeFile(join(source, 'index.js'), 'module.exports = {}\n')
      const archive = join(tmp, name.replaceAll('/', '-') + '.tgz')
      execFileSync('tar', ['-czf', archive, 'package'], { cwd: tmp })
      return archive
    }
    const candidate = await pack('@thestralui/example', '1.0.0')
    const react = await pack('react', '19.0.0')
    const manifest = {
      name: 'consumer-test',
      version: '1.0.0',
      private: true,
      dependencies: { react: '19.0.0' },
    }
    const lock = {
      name: manifest.name,
      version: manifest.version,
      lockfileVersion: 3,
      packages: {
        '': manifest,
        'node_modules/react': {
          version: '19.0.0',
          resolved: 'file:../react.tgz',
          license: 'MIT',
          integrity:
            'sha512-' +
            createHash('sha512')
              .update(await readFile(react))
              .digest('base64'),
        },
      },
    }
    const writeFixture = async () => {
      await writeFile(join(cwd, 'package.json'), JSON.stringify(manifest))
      await writeFile(join(cwd, 'package-lock.json'), JSON.stringify(lock))
    }
    const run = () =>
      installConsumer(
        process.cwd(),
        cwd,
        'fixture',
        ['@thestralui/example'],
        new Map([['@thestralui/example', candidate]])
      )
    await writeFixture()
    expect(await run()).toEqual({ count: 1, violations: [] })
    Object.assign(lock.packages, {
      'node_modules/react/node_modules/@thestralui/example': {
        version: '1.0.0',
        resolved: 'https://registry.npmjs.org/@thestralui/example/-/example-1.0.0.tgz',
      },
    })
    await writeFixture()
    await expect(run()).rejects.toThrow('must resolve to its exact candidate archive')
  } finally {
    await rm(tmp, { force: true, recursive: true })
  }
}, 30000)

test('first-party packages are licensed by the owner; their digest is still required', () => {
  const findings = auditComponents(
    [{ name: 'core', group: '@thestralui', version: '1.0.0' }],
    'fixture'
  )
  expect(findings.map((f) => f.rule)).toEqual(['consumer-sbom-digest'])
})

test('SBOM rejects a missing digest and an unreviewed license', () => {
  const findings = auditComponents(
    [{ name: 'seed', version: '1.0.0', licenses: [{ license: { id: 'UNLICENSED' } }] }],
    'fixture'
  )
  expect(findings.map((f) => f.rule)).toEqual([
    'consumer-sbom-digest',
    'consumer-license',
  ])
})
