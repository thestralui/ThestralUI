import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'
import Static from '@thestralui/compiler'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { beforeEach, expect, test, vi } from 'vitest'

// esbuild's build service is a child process, and it does not survive a Vite
// dev server restart: the next thestraluiPlugin() call lands on `write EPIPE` and
// takes the restart down with it. Vite already evaluates thestralui.config.ts and
// every component package through its own module runner, so the build file goes
// the same way and this integration needs no second toolchain at all.
//
// the whole point is that nothing here reaches esbuild, so this file replaces it
// with something that throws. it lives apart from loadThestralUI.test.ts because
// the paths there do legitimately use esbuild.
vi.mock('esbuild', () => {
  const unavailable = () => {
    throw new Error('the Vite build config loader must not reach esbuild')
  }
  const stub = { build: unavailable, buildSync: unavailable, context: unavailable }
  return { ...stub, default: stub }
})

const { createViteThestralUILoader, viteBuildConfigLoader } =
  await import('../src/loadThestralUI')

let outputRoot: string
beforeEach(() => {
  const workspace = createTestWorkspace('build-config-', {
    nodeModules: path.join(import.meta.dirname, '../../../../node_modules'),
  })
  outputRoot = workspace.root
  return workspace.dispose
})

test('evaluates thestralui.build.ts and reports every file it read', async () => {
  const root = path.join(outputRoot, 'project')
  await mkdir(root, { recursive: true })
  await writeFile(
    path.join(root, 'thestralui.build.ts'),
    `import { components } from './build-parts'
export default { components, config: './fixture.config.ts' }
`
  )
  await writeFile(
    path.join(root, 'build-parts.ts'),
    `export const components = ['thestralui', '@fixture/components']
`
  )

  const options = await Static.loadThestralUIBuildConfigAsync(
    { root, platform: 'web' },
    viteBuildConfigLoader
  )

  expect(options.components).toEqual(['thestralui', '@fixture/components'])
  expect(options.config).toBe('./fixture.config.ts')
  // the dependency list replaces esbuild's metafile inputs, and the plugin
  // watches it, so the relative import has to be in there too
  expect(Static.getThestralUIBuildConfigDependencies(options)).toEqual(
    expect.arrayContaining([
      path.join(root, 'thestralui.build.ts'),
      path.join(root, 'build-parts.ts'),
    ])
  )
})

test('retries a build config that failed to evaluate', async () => {
  // a build file is usually broken because it is mid-edit. holding onto the
  // rejected promise made one bad save poison every later load in the process,
  // which is what turned a typo into "server restart failed".
  const root = path.join(outputRoot, 'retry')
  const buildFile = path.join(root, 'thestralui.build.ts')
  await mkdir(root, { recursive: true })
  await writeFile(buildFile, `export default { components: [ \n`)

  const loader = createViteThestralUILoader({ root, buildFile })
  await expect(loader.loadThestralUIBuildConfig()).rejects.toThrow()
  expect(loader.getLoadPromise()).toBeNull()

  await writeFile(buildFile, `export default { components: ['thestralui'] }\n`)
  const options = await loader.loadThestralUIBuildConfig()
  expect(options.components).toEqual(['thestralui'])
})
