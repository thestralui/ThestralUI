import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import Module from 'node:module'
import { join } from 'node:path'
import { expect, onTestFinished, test } from 'vitest'
import {
  loadCompilerProject,
  loadThestralUISync,
  registerRequire,
} from '@thestralui/compiler'
import { generateThemes } from '@thestralui/compiler/generate-themes'
import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'
import { loadComponentsInner } from '../../../../devtools/compiler/src/static/node/bundleConfig'

function project() {
  const workspace = createTestWorkspace('compiler-session-', {
    nodeModules: join(import.meta.dirname, '../../../../node_modules'),
  })
  onTestFinished(workspace.dispose)
  return workspace.root
}

function hostState() {
  const loader = Module as unknown as {
    _resolveFilename: Function
    _extensions: Record<string, Function>
  }
  return {
    resolve: loader._resolveFilename,
    require: Module.prototype.require,
    extensions: { ...loader._extensions },
    sourceMaps: process.sourceMapsEnabled,
    dev: Object.getOwnPropertyDescriptor(globalThis, '__DEV__'),
    flags: [
      'IS_STATIC',
      'THESTRALUI_TARGET',
      'THESTRALUI_IS_SERVER',
      'THESTRALUI_KEEP_THEMES',
    ].map((key) => process.env[key]),
    listeners: ['exit', 'SIGINT', 'SIGTERM'].map((name) => process.listeners(name)),
  }
}

test('overlapping builds with one root and target isolate ignored imports, failures and artifacts', async () => {
  const root = project()
  const dependency = join(root, 'node_modules', 'device-only')
  mkdirSync(dependency, { recursive: true })
  writeFileSync(join(dependency, 'index.js'), 'throw new Error("missing device bridge")')
  const config = join(root, 'config.cjs')
  writeFileSync(
    config,
    `
    require('device-only')
    module.exports = { tokens: { space: { sample: 37 } } }
  `
  )
  const build = (ignored: string[], disableInitialBuild = false) =>
    loadCompilerProject({
      root,
      target: 'web',
      generation: 'same-generation',
      options: {
        config,
        components: [],
        dangerouslyIgnoreStaticEvaluationModules: ignored,
        disableInitialBuild,
      },
    })

  const initial = hostState()
  const [allowed, rejected] = await Promise.allSettled([
    build(['device-only']),
    build([]),
  ])
  expect(rejected).toMatchObject({
    status: 'rejected',
    reason: { message: expect.stringContaining('missing device bridge') },
  })
  expect(allowed.status).toBe('fulfilled')
  if (allowed.status !== 'fulfilled') throw allowed.reason
  expect(allowed.value.projectInfo.thestraluiConfig?.tokens.space.sample.val).toBe(37)
  expect(allowed.value.cacheStamp).toBeTruthy()
  const cached = await build(['device-only'], true)
  expect(cached.projectInfo.thestraluiConfig?.tokens.space.sample.val).toBe(37)
  const files = (sources: string[] = []) => [...new Set(sources)].sort()
  expect(files(cached.projectInfo.stampSources)).toEqual(
    files(allowed.value.projectInfo.stampSources)
  )
  expect(cached.cacheStamp).toBe(allowed.value.cacheStamp)
  expect(
    JSON.parse(readFileSync(join(root, '.thestralui', 'thestralui.config.json'), 'utf8'))
      .thestraluiConfig.tokens.space.sample.val
  ).toBe(37)
  expect(hostState()).toEqual(initial)
})

test('failed and nested synchronous evaluations restore the exact host loader and environment', async () => {
  const root = project()
  const initial = hostState()
  const outer = registerRequire('web', { ignoredModules: ['outer-only'] })
  try {
    const during = hostState()
    const inner = registerRequire('native', { ignoredModules: ['inner-only'] })
    try {
      expect(inner.thestraluiRequire('inner-only')).toEqual({})
      expect(() => inner.thestraluiRequire('outer-only')).toThrow('outer-only')
    } finally {
      inner.unregister()
    }
    expect(hostState()).toEqual(during)
    expect(outer.thestraluiRequire('outer-only')).toEqual({})
  } finally {
    outer.unregister()
  }
  const config = join(root, 'broken.ts')
  writeFileSync(config, 'throw new Error("deliberate failure")')
  expect(() => loadThestralUISync({ root, platform: 'web', config })).toThrow(
    'deliberate failure'
  )
  expect(hostState()).toEqual(initial)
  const theme = join(root, 'theme.ts')
  writeFileSync(
    theme,
    `
    if (!import.meta.url.endsWith('/theme.ts')) throw new Error("wrong builder URL")
    export const themes = { light: { color: "#123" } }
  `
  )
  expect((await generateThemes(theme))?.generated).toContain('#123')
  expect(hostState()).toEqual(initial)
})

test('async component evaluation owns only its own temporary files and no process signals', async () => {
  const root = project()
  const component = join(root, 'SessionControl.mjs')
  writeFileSync(component, 'export const SessionControl = { staticConfig: {} }')
  const initial = hostState()
  const options = { root, platform: 'web' as const, components: [component] }
  const first = loadComponentsInner(options, true)
  const second = loadComponentsInner(options, true)
  const during = hostState()
  const results = await Promise.all([first, second])
  expect(during).toEqual(initial)
  for (const result of results)
    expect(result[0].nameToInfo).toHaveProperty('SessionControl')
  expect(hostState()).toEqual(initial)
  expect(
    readdirSync(join(root, '.thestralui')).filter((file) =>
      file.includes('SessionControl')
    )
  ).toEqual([])
})
