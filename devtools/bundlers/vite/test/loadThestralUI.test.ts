import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'
import Static from '@thestralui/compiler'
import { regenerateConfigSync } from '../../../compiler/src/static/node/regenerateConfig'
import { execFile } from 'node:child_process'
import {
  access,
  cp,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  symlink,
  stat,
  writeFile,
} from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { API, DiagnosticCategory } from 'typescript/unstable/async'
import { build, createServer, isRunnableDevEnvironment } from 'vite'
import type { HotPayload, Plugin } from 'vite'
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

import {
  createViteThestralUILoader,
  THESTRALUI_EVALUATION_ENVIRONMENT,
} from '../src/loadThestralUI'
import {
  createThestralUIPlugins,
  thestraluiNativePlugin,
  thestraluiPlugin,
} from '../src/plugin'

const execFileAsync = promisify(execFile)
const { root: fixtureRoot, dispose } = createTestWorkspace('module-runner-', {
  nodeModules: path.join(import.meta.dirname, '../../../../node_modules'),
})
beforeAll(async () => {
  const template = path.resolve(__dirname, 'fixtures/module-runner')
  for (const input of [
    'package.json',
    'packages',
    'src',
    'thestralui.build.config.ts',
    'thestralui.config.ts',
  ]) {
    await cp(path.join(template, input), path.join(fixtureRoot, input), {
      recursive: true,
      filter: (file) => path.basename(file) !== 'node_modules',
    })
  }
})
afterAll(dispose)
const fixtureRequire = createRequire(path.join(fixtureRoot, 'package.json'))
const appPath = path.join(fixtureRoot, 'src/App.tsx')
const resolutionPath = path.join(fixtureRoot, 'packages/workspace/src/resolution.ts')
const configSpacePath = path.join(fixtureRoot, 'packages/workspace/src/config-space.ts')

const componentEntryPath = path.join(fixtureRoot, 'packages/components/src/index.ts')
const evaluationFixturePackagePath = path.join(fixtureRoot, 'packages/evaluation-fixture')
const evaluationFixtureRuntimeBasePath = path.join(
  fixtureRoot,
  '.evaluation-fixture-runtime'
)
// unique per test: the fixture package is imported natively (externalized), and a
// stable file URL would hit node's ESM cache so its top-level globals never re-run
let fixtureRuntimeGeneration = 0
let evaluationFixturePhysicalRuntimePath = evaluationFixtureRuntimeBasePath
const evaluationFixtureRuntimePath = path.join(
  fixtureRoot,
  'node_modules/@thestralui/evaluation-fixture'
)
const compilerConditionFixturePath = path.join(
  fixtureRoot,
  'packages/compiler-condition-fixture'
)
const compilerConditionFixtureRuntimePath = path.join(
  fixtureRoot,
  'node_modules/@thestralui/compiler-condition-fixture'
)
const userNoExternalFixturePath = path.join(
  fixtureRoot,
  'packages/user-no-external-fixture'
)
const userNoExternalFixtureRuntimePath = path.join(
  fixtureRoot,
  'node_modules/@thestralui/user-no-external-fixture'
)
const metroFallbackPath = path.join(evaluationFixtureRuntimePath, 'metro/value/index.js')
const userAliasPath = path.join(fixtureRoot, 'packages/workspace/src/user-alias.ts')
const watchOutputRoot = path.join(fixtureRoot, '.watch-dist')
const fixtureComponents = ['@fixture/components', '@fixture/components/static']
const directPackageFixtureComponents = [
  ...fixtureComponents,
  'thestralui',
  'thestralui/unstyled',
]
const evaluationPipelineId = '\0fixture-evaluation-pipeline'
const oneCompilerResolutionId = '\0fixture-one-compiler-resolution'
const fixtureAliases = {
  '#workspace-resolution': resolutionPath,
}

function isEvaluationCorePluginName(name: string) {
  return name === 'alias' || name.startsWith('vite:') || name.startsWith('builtin:vite-')
}

function fixtureResolverPlugin(): Plugin {
  const resolveId = (source: string) => {
    if (source === '#evaluation-pipeline') {
      return evaluationPipelineId
    }
    if (source === '#plugin-resolution') {
      return path.join(fixtureRoot, 'packages/workspace/src/plugin-resolution.ts')
    }
    if (source === '#config-space') {
      return configSpacePath
    }
  }
  const load = async function (this: any, id: string) {
    if (id === evaluationPipelineId) {
      const plugins = this.environment.plugins as Plugin[]
      const oneTsconfigPaths = plugins.find(
        (plugin) => plugin.name === 'one:tsconfig-paths'
      )
      const oneTsconfigPathsOrder =
        typeof oneTsconfigPaths?.resolveId === 'object'
          ? oneTsconfigPaths.resolveId.order
          : undefined
      const sliderResolution = await this.resolve(
        'thestralui/slider',
        path.join(fixtureRoot, 'thestralui.config.ts')
      )
      const thestraluiResolution = await this.resolve(
        'thestralui',
        path.join(fixtureRoot, 'thestralui.config.ts')
      )
      return `export default ${JSON.stringify(plugins.map((plugin) => plugin.name))}; export const oneTsconfigPathsOrder = ${JSON.stringify(oneTsconfigPathsOrder)}; export const sliderResolution = ${JSON.stringify({ id: sliderResolution?.id, external: sliderResolution?.external === true })}; export const thestraluiResolution = ${JSON.stringify({ id: thestraluiResolution?.id, external: thestraluiResolution?.external === true })}`
    }
  }
  return {
    name: 'fixture-user-resolver',
    enforce: 'pre',
    resolveId,
    load,
    applyToEnvironment() {
      return {
        name: 'fixture-user-resolver:environment',
        enforce: 'pre',
        resolveId,
        load,
      }
    },
  }
}

function oneTsconfigPathsPlugin(): Plugin {
  return {
    name: 'one:tsconfig-paths',
    enforce: 'pre',
    config() {
      return {
        resolve: {
          tsconfigPaths: true,
        },
      }
    },
    resolveId: {
      order: 'pre',
      handler(source) {
        if (source === '@thestralui/evaluation-fixture/value') {
          return metroFallbackPath
        }
        if (source === '~/user-alias') {
          ;(globalThis as any).__thestraluiFixtureTsconfigPathsContext =
            this.environment?.name
          return userAliasPath
        }
      },
    },
  }
}

function environmentSpecificCompilerPlugins(
  apply: 'serve' | 'build' = 'build'
): Plugin[] {
  const recordLifecycle = (pluginName: string, hook: string) => {
    ;((globalThis as any).__thestraluiFixtureOneConfigLifecycles ??= []).push(
      `${pluginName}:${hook}`
    )
  }
  const recordTransform = (pluginName: string, environmentName: string | undefined) => {
    ;((globalThis as any).__thestraluiFixtureOneTransformEnvironments ??= []).push(
      `${pluginName}:${environmentName}`
    )
  }
  return [
    {
      name: 'one:compiler',
      apply,
      enforce: 'pre',
      config() {
        recordLifecycle('one:compiler', 'config')
      },
      configResolved() {
        recordLifecycle('one:compiler', 'configResolved')
      },
      resolveId(source, importer) {
        if (source !== '#plugin-resolution') return
        const evaluationProbe = (globalThis as any).__thestraluiFixtureOwnedEvaluation
        const environmentName = this.environment?.name
        if (importer?.endsWith('thestralui.config.ts')) {
          evaluationProbe?.push(`one:resolve:${environmentName}:config`)
        } else if (importer?.endsWith('/packages/components/src/resolution.ts')) {
          evaluationProbe?.push(`one:resolve:${environmentName}:component`)
        }
        return oneCompilerResolutionId
      },
      load(id) {
        if (id !== oneCompilerResolutionId) return
        ;(globalThis as any).__thestraluiFixtureOwnedEvaluation?.push(
          `one:load:${this.environment?.name}`
        )
        return `export const resolution = 'user-plugin'`
      },
      transform() {
        const environmentName = this.environment?.name
        recordTransform('one:compiler', environmentName)
        if (environmentName !== 'client' && environmentName !== 'ssr') {
          throw new Error(`Invalid env: ${environmentName}`)
        }
      },
    },
    {
      name: 'one:compiler-css-to-js',
      apply,
      config() {
        recordLifecycle('one:compiler-css-to-js', 'config')
      },
      configResolved() {
        recordLifecycle('one:compiler-css-to-js', 'configResolved')
      },
      transform() {
        const environmentName = this.environment?.name
        recordTransform('one:compiler-css-to-js', environmentName)
        if (environmentName !== 'client' && environmentName !== 'ssr') {
          throw new Error(`Invalid env: ${environmentName}`)
        }
      },
    },
  ]
}

type LifecycleCounts = {
  options: number
  buildStart: number
  buildEnd: number
  closeBundle: number
}

function commandResolverPlugin(
  command: 'serve' | 'build',
  lifecycle?: LifecycleCounts,
  useBuildProofConfig = false
): Plugin {
  const resolveId = (source: string) => {
    if (source === '#fixture-config') {
      ;((globalThis as any).__thestraluiFixtureOwnedEvaluation ??= []).push(
        `resolve:${command}`
      )
      return path.join(
        fixtureRoot,
        command === 'build' && useBuildProofConfig
          ? 'thestralui.build.config.ts'
          : 'thestralui.config.ts'
      )
    }
    if (source === '#command-resolution') {
      return path.join(fixtureRoot, `packages/workspace/src/${command}-resolution.ts`)
    }
  }
  const options = () => {
    if (lifecycle) lifecycle.options++
  }
  const buildStart = () => {
    if (lifecycle) lifecycle.buildStart++
  }
  const buildEnd = () => {
    if (lifecycle) lifecycle.buildEnd++
  }
  const closeBundle = () => {
    if (lifecycle) lifecycle.closeBundle++
  }
  return {
    name: `fixture-${command}-resolver`,
    apply: command,
    enforce: 'pre',
    options,
    buildStart,
    buildEnd,
    closeBundle,
    resolveId,
    applyToEnvironment() {
      return {
        name: `fixture-${command}-resolver:environment`,
        enforce: 'pre',
        options,
        buildStart,
        buildEnd,
        closeBundle,
        resolveId,
      }
    },
  }
}

function fixturePlugins(lifecycle?: LifecycleCounts, includeOneTsconfigPaths = false) {
  return [
    ...(includeOneTsconfigPaths ? [oneTsconfigPathsPlugin()] : []),
    fixtureResolverPlugin(),
    commandResolverPlugin('serve'),
    commandResolverPlugin('build', lifecycle, includeOneTsconfigPaths),
  ]
}

type TransformVisits = Record<'client' | 'ssr', number>

function getTransformVisits(): TransformVisits {
  return ((globalThis as any).__thestraluiFixtureTransformVisits ??= {
    client: 0,
    ssr: 0,
  })
}

function fixtureTransformProbePlugin(): Plugin {
  return {
    name: 'fixture-transform-probe',
    transform(this: any, _source, id) {
      if (path.resolve(id.split('?')[0]) !== appPath) return
      const environmentName: string | undefined = this.environment?.name
      if (environmentName === 'client' || environmentName === 'ssr') {
        getTransformVisits()[environmentName]++
      }
    },
  }
}

function expectMediaPaddingCss(css: string | undefined, breakpoint: number) {
  expect(css).toBeTruthy()
  expect(css).toMatch(
    new RegExp(`\\(\\s*(?:width\\s*>=|min-width\\s*:)\\s*${breakpoint}px\\s*\\)`)
  )
  expect(css).toMatch(/padding\s*:\s*9px/)
}

async function waitForFileChange(
  server: Awaited<ReturnType<typeof createServer>>,
  file: string,
  stage: string
) {
  await new Promise<void>((resolve, reject) => {
    const normalizedFile = path.resolve(file)
    const cleanup = () => {
      clearTimeout(timeout)
      server.watcher.off('change', onChange)
    }
    const onChange = (changedFile: string) => {
      if (path.resolve(changedFile) !== normalizedFile) return
      cleanup()
      setTimeout(resolve, 100)
    }
    const timeout = setTimeout(() => {
      cleanup()
      reject(
        new Error(`Timed out waiting for ${stage} watcher change: ${normalizedFile}`)
      )
    }, 5_000)
    server.watcher.on('change', onChange)
  })
}

async function readBuiltCss(outDir: string) {
  const cssFile = (await readdir(outDir)).find((file) => file.endsWith('.css'))
  if (!cssFile) throw new Error(`Expected CSS output in ${outDir}`)
  return readFile(path.join(outDir, cssFile), 'utf8')
}

function getBuildOutput(result: Awaited<ReturnType<typeof build>>) {
  const outputs = Array.isArray(result) ? result : [result]
  return outputs
    .flatMap((output: any) => output.output || [])
    .map((output: any) =>
      output.type === 'asset'
        ? typeof output.source === 'string'
          ? output.source
          : Buffer.from(output.source).toString('utf8')
        : output.code
    )
    .join('\n')
}

function waitForWatchBuild(watcher: any) {
  return new Promise<void>((resolve, reject) => {
    const onEvent = (event: any) => {
      if (event.code === 'ERROR') {
        watcher.off?.('event', onEvent)
        reject(event.error)
      }
      if (event.code === 'END') {
        watcher.off?.('event', onEvent)
        resolve()
      }
    }
    watcher.on('event', onEvent)
  })
}

const servers: Awaited<ReturnType<typeof createServer>>[] = []
let previousCwd = ''
let previousDisableSliderInterval: string | undefined

beforeEach(async () => {
  previousCwd = process.cwd()
  previousDisableSliderInterval = process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
  delete process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
  process.chdir(fixtureRoot)
  const fixturePackageScope = path.join(fixtureRoot, 'node_modules/@thestralui')
  const fixtureConditionalScope = path.join(fixtureRoot, 'node_modules/@fixture')
  await mkdir(fixturePackageScope, { recursive: true })
  await mkdir(fixtureConditionalScope, { recursive: true })
  await symlink(
    path.join(fixtureRoot, 'packages/components'),
    path.join(fixtureConditionalScope, 'components'),
    'dir'
  )
  evaluationFixturePhysicalRuntimePath = path.join(
    evaluationFixtureRuntimeBasePath,
    String(++fixtureRuntimeGeneration)
  )
  await cp(evaluationFixturePackagePath, evaluationFixturePhysicalRuntimePath, {
    recursive: true,
  })
  await rename(
    path.join(evaluationFixturePhysicalRuntimePath, 'package.json.fixture'),
    path.join(evaluationFixturePhysicalRuntimePath, 'package.json')
  )
  await symlink(evaluationFixturePhysicalRuntimePath, evaluationFixtureRuntimePath, 'dir')
  await symlink(
    path.join(fixtureRoot, 'packages/conditional'),
    path.join(fixtureConditionalScope, 'conditional'),
    'dir'
  )
  await symlink(compilerConditionFixturePath, compilerConditionFixtureRuntimePath, 'dir')
  await symlink(userNoExternalFixturePath, userNoExternalFixtureRuntimePath, 'dir')
})

afterEach(async () => {
  try {
    await Promise.all(servers.splice(0).map((server) => server.close()))
  } finally {
    process.chdir(previousCwd)
    delete (globalThis as any).__thestraluiFixtureEvaluationOrder
    delete (globalThis as any).__thestraluiFixtureOwnedEvaluation
    delete (globalThis as any).__thestraluiFixtureOwnedPluginNames
    delete (globalThis as any).__thestraluiFixtureSliderIntervalDisabled
    delete (globalThis as any).__thestraluiFixtureSliderModuleLoaded
    delete (globalThis as any).__thestraluiFixtureSliderResolution
    delete (globalThis as any).__thestraluiFixtureThestralUIBarrelLoaded
    delete (globalThis as any).__thestraluiFixtureThestralUIResolution
    delete (globalThis as any).__thestraluiFixtureTransformVisits
    delete (globalThis as any).__thestraluiFixtureTsconfigPathsContext
    delete (globalThis as any).__thestraluiFixturePackageExportPath
    delete (globalThis as any).__thestraluiFixturePackageExportResolution
    delete (globalThis as any).__thestraluiFixtureMetroFallbackUsed
    delete (globalThis as any).__thestraluiFixtureOneTsconfigPathsOrder
    delete (globalThis as any).__thestraluiFixtureOneConfigLifecycles
    delete (globalThis as any).__thestraluiFixtureOneTransformEnvironments
    await rm(path.join(fixtureRoot, 'node_modules'), { force: true, recursive: true })
    await rm(evaluationFixtureRuntimeBasePath, { force: true, recursive: true })
    await rm(watchOutputRoot, { force: true, recursive: true })
    await rm(path.join(fixtureRoot, '.thestralui'), { force: true, recursive: true })
    if (previousDisableSliderInterval === undefined) {
      delete process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
    } else {
      process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL = previousDisableSliderInterval
    }
  }
})

test('clears loader state when closing an owned environment fails', async () => {
  const loader = createViteThestralUILoader({ disable: true })
  await loader.loadThestralUIBuildConfig()
  const closeError = new Error('fixture close failed')
  const close = vi.fn().mockRejectedValue(closeError)
  loader.setEnvironment({ close } as any, { owned: true })

  await expect(loader.cleanup()).rejects.toBe(closeError)
  expect(close).toHaveBeenCalledOnce()
  expect(loader.getEnvironment()).toBeNull()
  expect(loader.getLoadPromise()).toBeNull()
  expect(loader.getThestralUIOptions()).toBeNull()
})

test.each(['ios', 'android', 'macos'] as const)(
  'evaluates %s theme factories before web aliases with extraction enabled',
  async (nativePlatform) => {
    const configPath = path.join(watchOutputRoot, 'native-colors.config.ts')
    await mkdir(watchOutputRoot, { recursive: true })
    await writeFile(
      configPath,
      `import { createThestralUI } from 'thestralui'
import { defaultConfig } from 'thestralui/presets/v6'
import { PlatformColor, DynamicColorIOS } from 'react-native'
export const color = PlatformColor('labelColor')
export const dynamicFactory = DynamicColorIOS
export const background = ${nativePlatform === 'android' ? "'#fff'" : "DynamicColorIOS({ light: '#fff', dark: '#000' })"}
export default createThestralUI({ ...defaultConfig, themes: {
  light: { ...defaultConfig.themes.light, color, background },
  dark: { ...defaultConfig.themes.dark, color, background },
} })`
    )
    const options = {
      root: fixtureRoot,
      config: configPath,
      components: ['thestralui/styling'],
      platform: 'native' as const,
      nativePlatform,
    }
    const server = await createServer({
      configFile: false,
      root: fixtureRoot,
      logLevel: 'silent',
      server: { middlewareMode: true },
      resolve: { alias: { 'react-native': fixtureRequire.resolve('react-native-web') } },
      plugins: [thestraluiPlugin(options)],
    })
    servers.push(server)
    const environment = server.environments[THESTRALUI_EVALUATION_ENVIRONMENT]
    expect(isRunnableDevEnvironment(environment)).toBe(true)
    if (!isRunnableDevEnvironment(environment)) throw new Error('Expected module runner')
    const loader = createViteThestralUILoader(options)
    loader.setEnvironment(environment)
    expect((await loader.loadThestralUIBuildConfig()).platform).toBe('native')
    const project = await loader.getCompilerProject()
    const evaluated = await environment.runner.import(configPath)
    expect(project.projectInfo.thestraluiConfig?.themes.light.color?.val).toBe(
      evaluated.color
    )
    expect(project.projectInfo.thestraluiConfig?.themes.light.background?.val).toBe(
      evaluated.background
    )
    expect(evaluated.color).toEqual(
      nativePlatform === 'android'
        ? { resource_paths: ['labelColor'] }
        : { semantic: ['labelColor'] }
    )
    if (nativePlatform === 'android') {
      expect(() => evaluated.dynamicFactory({ light: '#fff', dark: '#000' })).toThrow(
        'DynamicColorIOS is not available'
      )
    } else {
      expect(evaluated.background).toMatchObject({
        dynamic: { light: '#fff', dark: '#000' },
      })
    }
    expect(environment.config.define?.['process.env.THESTRALUI_TARGET']).toBe('"native"')

    // the native provider uses the static evaluator rather than Vite's runner.
    const nativeProject = await Static.loadCompilerProject({
      root: fixtureRoot,
      target: 'native',
      generation: 'native-color-fixture',
      options,
      rebuild: true,
      async resolveComponents(moduleNames) {
        return moduleNames.map((moduleName) => ({
          moduleName,
          id: fixtureRequire.resolve(moduleName),
        }))
      },
    })
    expect(nativeProject.projectInfo.thestraluiConfig?.themes.light.color?.val).toEqual(
      evaluated.color
    )
    expect(
      nativeProject.projectInfo.thestraluiConfig?.themes.light.background?.val
    ).toEqual(evaluated.background)
  }
)

test('native provider lowers source in One Rolldown for iOS and Android', async () => {
  const outputCSS = path.join(watchOutputRoot, 'native-output.css')
  const nativeRoot = path.join(watchOutputRoot, 'native-project')
  const rootConfigPath = path.join(nativeRoot, 'native-root.config.cjs')
  const buildConfigPath = path.join(nativeRoot, 'thestralui.build.ts')
  const buildOptionsPath = path.join(nativeRoot, 'native-build-options.ts')
  const writeNativeConfig = (space: number) =>
    writeFile(
      rootConfigPath,
      `const { createThestralUI } = require('thestralui/styling')
const { defaultConfig } = require('thestralui/presets/v6')
const { PlatformColor } = require('react-native')
module.exports = createThestralUI({
  ...defaultConfig,
  themes: {
    light: { ...defaultConfig.themes.light, color: PlatformColor('labelColor') },
    dark: { ...defaultConfig.themes.dark, color: PlatformColor('labelColor') },
  },
  tokens: {
    ...defaultConfig.tokens,
    space: { ...defaultConfig.tokens.space, fixtureNative: ${space} },
  },
})
`
    )
  await mkdir(nativeRoot, { recursive: true })
  await symlink(
    path.join(fixtureRoot, 'node_modules'),
    path.join(nativeRoot, 'node_modules'),
    'dir'
  )
  await writeFile(outputCSS, 'keep-web-css')
  await writeNativeConfig(12)
  await writeFile(
    buildConfigPath,
    `import { compilerOptions } from './native-build-options'
export default compilerOptions
`
  )
  await writeFile(
    buildOptionsPath,
    `export const compilerOptions = {
  config: './native-root.config.cjs',
  components: ['thestralui'],
}
`
  )
  const plugin = thestraluiNativePlugin({
    buildFile: path.relative(nativeRoot, buildConfigPath),
    outputCSS,
  })
  const createNativePlugin = (plugin.api as any).vxrnNative
  expect(createNativePlugin).toBeTypeOf('function')
  const watched = new Set<string>()
  const transformContext = {
    addWatchFile(id: string) {
      watched.add(id)
    },
    async resolve(specifier: string) {
      if (specifier === 'thestralui/styling' || specifier === 'thestralui') {
        return { id: fixtureRequire.resolve(specifier) }
      }
      return null
    },
  } as any
  let androidPlugin: Plugin | undefined
  for (const platform of ['ios', 'android']) {
    const nativePlugin = createNativePlugin({
      root: nativeRoot,
      platform,
      dev: false,
    }) as Plugin
    if (platform === 'android') androidPlugin = nativePlugin
    const transform =
      typeof nativePlugin.transform === 'object'
        ? nativePlugin.transform.handler
        : nativePlugin.transform
    const result = await transform?.call(
      transformContext,
      `
import { View } from 'thestralui'
export function App() {
  return <View x={12} y={8} testID="native-vite" />
}
`,
      path.join(nativeRoot, `src/NativeApp.${platform}.tsx`)
    )

    expect(result).toBeTruthy()
    expect(typeof result === 'object' && result?.code).toContain(
      '<__ThestralUINativeView'
    )
    expect(typeof result === 'object' && result?.code).toContain('"translateX":12')
    expect(typeof result === 'object' && result?.code).not.toContain('.thestralui.css')
  }
  expect(watched).toContain(rootConfigPath)
  expect(watched).toContain(buildOptionsPath)

  const transform =
    typeof androidPlugin!.transform === 'object'
      ? androidPlugin!.transform.handler
      : androidPlugin!.transform
  const source = `
import { View } from 'thestralui'
export const App = () => <View padding="fixtureNative" />
`
  const id = path.join(nativeRoot, 'src/NativeConfigReload.android.tsx')
  const before = await transform?.call(transformContext, source, id)
  // four equal sides compile to the one native shorthand
  expect(typeof before === 'object' && before?.code).toContain('"padding":12')

  await writeNativeConfig(24)
  if (typeof androidPlugin!.watchChange === 'function') {
    androidPlugin!.watchChange.call(transformContext, rootConfigPath, { event: 'update' })
  }
  const after = await transform?.call(transformContext, source, id)
  expect(typeof after === 'object' && after?.code).toContain('"padding":24')
  expect(typeof after === 'object' && after?.code).not.toContain('"padding":12')

  await writeFile(buildOptionsPath, `export const compilerOptions = {`)
  if (typeof androidPlugin!.watchChange === 'function') {
    androidPlugin!.watchChange.call(transformContext, buildOptionsPath, {
      event: 'update',
    })
  }
  await expect(transform?.call(transformContext, source, id)).rejects.toThrow()

  await writeFile(
    buildOptionsPath,
    `export const compilerOptions = {
  config: './native-root.config.cjs',
  components: ['thestralui'],
}
`
  )
  if (typeof androidPlugin!.watchChange === 'function') {
    androidPlugin!.watchChange.call(transformContext, buildOptionsPath, {
      event: 'update',
    })
  }
  const retried = await transform?.call(transformContext, source, id)
  expect(typeof retried === 'object' && retried?.code).toContain('"padding":24')
  expect(await readFile(outputCSS, 'utf8')).toBe('keep-web-css')
}, 20_000)

test('regenerates config artifacts on imported token edits with extraction disabled', async () => {
  const outputCSS = path.join(watchOutputRoot, 'config.css')
  const configJSON = path.join(fixtureRoot, '.thestralui/thestralui.config.json')
  const original = await readFile(configSpacePath, 'utf8')
  const server = await createServer({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    server: { middlewareMode: true },
    resolve: { alias: fixtureAliases },
    plugins: [
      ...fixturePlugins(),
      thestraluiPlugin({
        root: fixtureRoot,
        config: 'thestralui.config.ts',
        components: fixtureComponents,
        disableExtraction: true,
        outputCSS,
      }),
    ],
  })
  servers.push(server)
  try {
    const initialCSS = await readFile(outputCSS, 'utf8')
    const initialConfig = await readFile(configJSON, 'utf8')
    expect(initialCSS).toContain('--c-space-fixture:16px')
    expect(JSON.parse(initialConfig).thestraluiConfig.media.sm.minWidth).toBe(16)
    await writeFile(configSpacePath, original.replace('1', '4'))
    await vi.waitFor(async () => {
      expect(await readFile(outputCSS, 'utf8')).toContain('--c-space-fixture:19px')
      expect(
        JSON.parse(await readFile(configJSON, 'utf8')).thestraluiConfig.media.sm.minWidth
      ).toBe(19)
    })
    const promptPath = path.join(fixtureRoot, '.thestralui/prompt.md')
    expect(await readFile(promptPath, 'utf8')).toContain('19')
    const paths = [outputCSS, configJSON, promptPath]
    const before = await Promise.all(
      paths.map(async (file) => (await stat(file)).mtimeMs)
    )
    const send = vi.spyOn(server.environments.client.hot, 'send')
    await writeFile(
      configSpacePath,
      `${original.replace('1', '4')}\n// unchanged values\n`
    )
    await vi.waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'full-reload', triggeredBy: configSpacePath })
      )
    )
    expect(
      await Promise.all(paths.map(async (file) => (await stat(file)).mtimeMs))
    ).toEqual(before)

    send.mockClear()
    await writeFile(configSpacePath, 'export const space = ;')
    await vi.waitFor(() =>
      expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' }))
    )
    expect(
      await Promise.all(paths.map(async (file) => (await stat(file)).mtimeMs))
    ).toEqual(before)
    await writeFile(configSpacePath, original.replace('1', '5'))
    await vi.waitFor(async () => {
      expect(await readFile(outputCSS, 'utf8')).toContain('--c-space-fixture:20px')
      expect(
        JSON.parse(await readFile(configJSON, 'utf8')).thestraluiConfig.media.sm.minWidth
      ).toBe(20)
    })
  } finally {
    await server.close()
    servers.splice(servers.indexOf(server), 1)
    await writeFile(configSpacePath, original)
    await rm(path.join(fixtureRoot, '.thestralui'), { recursive: true, force: true })
  }
}, 10_000)

test('adds each config dependency to the watcher once, however many edits land', async () => {
  // chokidar's fsevents backend builds a fresh listener closure per add() and
  // never dedupes or removes one, and it consolidates the whole project onto a
  // single watch root. re-adding the config's dependencies on every hot update
  // therefore grows one Set without bound, and every filesystem event under the
  // project then runs all of it. a real app reached 45,228 listeners for ~300
  // files in three hours, which held a core at 100%.
  const outputCSS = path.join(watchOutputRoot, 'watch-add.css')
  const configJSON = path.join(fixtureRoot, '.thestralui/thestralui.config.json')
  const original = await readFile(configSpacePath, 'utf8')
  const server = await createServer({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    server: { middlewareMode: true },
    resolve: { alias: fixtureAliases },
    plugins: [
      ...fixturePlugins(),
      thestraluiPlugin({
        root: fixtureRoot,
        config: 'thestralui.config.ts',
        components: fixtureComponents,
        disableExtraction: true,
        outputCSS,
      }),
    ],
  })
  servers.push(server)
  const add = vi.spyOn(server.watcher, 'add')
  // every artifact of one generation, so the next edit lands after the previous
  // reload finished rather than as soon as the css happened to be flushed
  const settledAt = async (space: string) => {
    expect(await readFile(outputCSS, 'utf8')).toContain(
      `--c-space-fixture:${15 + Number(space)}px`
    )
    expect(
      JSON.parse(await readFile(configJSON, 'utf8')).thestraluiConfig.media.sm.minWidth
    ).toBe(15 + Number(space))
  }
  try {
    // the first load has to finish before the first edit, or the edit races it
    // and its hot update is overwritten by the load that was already in flight
    await vi.waitFor(() => settledAt('1'))
    // values no other test in this file writes: the compiler's plan cache lives
    // for the whole process, so a space another test already compiled here would
    // hit that cache and never rewrite this test's css
    for (const space of ['6', '7', '8']) {
      await writeFile(configSpacePath, original.replace('1', space))
      await vi.waitFor(() => settledAt(space))
    }
    const added = add.mock.calls.flatMap(([paths]) =>
      typeof paths === 'string' ? [paths] : [...paths]
    )
    expect(added.length).toBeGreaterThan(0)
    expect(added).toEqual([...new Set(added)])
  } finally {
    add.mockRestore()
    await server.close()
    servers.splice(servers.indexOf(server), 1)
    await writeFile(configSpacePath, original)
    await rm(path.join(fixtureRoot, '.thestralui'), { recursive: true, force: true })
  }
}, 20_000)

test('serializes compiler and config loads while retaining unrelated modules', async () => {
  const outputCSS = path.join(watchOutputRoot, 'config.css')
  const configJSON = path.join(fixtureRoot, '.thestralui/thestralui.config.json')
  const promptPath = path.join(fixtureRoot, '.thestralui/prompt.md')
  const original = await readFile(configSpacePath, 'utf8')
  const server = await createServer({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    server: { middlewareMode: true, watch: null },
    resolve: { alias: fixtureAliases },
    plugins: [...fixturePlugins(), thestraluiPlugin({ disable: true })],
  })
  servers.push(server)
  const environment = server.environments[THESTRALUI_EVALUATION_ENVIRONMENT]
  if (!isRunnableDevEnvironment(environment)) throw new Error('Expected module runner')
  const options = {
    root: fixtureRoot,
    config: 'thestralui.config.ts',
    components: fixtureComponents,
    outputCSS,
  }
  const loader = createViteThestralUILoader(options)
  loader.setEnvironment(environment)
  await loader.ensureFullConfigLoaded()
  const singleton = await environment.runner.import(resolutionPath)
  const projectLoad = vi.spyOn(Static, 'loadCompilerProject')
  const load = Static.loadThestralUIFromModules
  const entered = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const writer = vi
    .spyOn(Static, 'loadThestralUIFromModules')
    .mockImplementationOnce(async (...args) => {
      entered.resolve()
      await release.promise
      return load(...args)
    })
  try {
    await writeFile(configSpacePath, original.replace('1', '4'))
    for (const module of environment.moduleGraph.getModulesByFile(configSpacePath) ??
      []) {
      environment.moduleGraph.invalidateModule(module)
    }
    loader.invalidate(configSpacePath)
    const compilerLoad = loader.getCompilerProject()
    await entered.promise
    await writeFile(configSpacePath, original.replace('1', '5'))
    for (const module of environment.moduleGraph.getModulesByFile(configSpacePath) ??
      []) {
      environment.moduleGraph.invalidateModule(module)
    }
    loader.invalidate(configSpacePath)
    const configLoad = loader.ensureFullConfigLoaded()
    await loader.loadThestralUIBuildConfig()
    const loadsBeforeRelease = projectLoad.mock.calls.length
    release.resolve()
    await Promise.all([compilerLoad, configLoad])
    expect(loadsBeforeRelease).toBe(1)
    expect(writer).toHaveBeenCalledTimes(2)
    expect(await readFile(outputCSS, 'utf8')).toContain('--c-space-fixture:20px')
    expect(
      JSON.parse(await readFile(configJSON, 'utf8')).thestraluiConfig.media.sm.minWidth
    ).toBe(20)
    expect(await environment.runner.import(resolutionPath)).toBe(singleton)

    const paths = [configJSON, promptPath]
    const contents = await Promise.all(paths.map((file) => readFile(file, 'utf8')))
    const mtimes = await Promise.all(
      paths.map(async (file) => (await stat(file)).mtimeMs)
    )
    const project = await loader.getCompilerProject()
    const { components, nameToPaths, thestraluiConfig } = project.projectInfo
    if (!components || !nameToPaths || !thestraluiConfig) {
      throw new Error('Expected a fully evaluated compiler project')
    }
    const config = { ...project.projectInfo, components, nameToPaths, thestraluiConfig }
    regenerateConfigSync(options, config)
    expect(
      await Promise.all(paths.map(async (file) => (await stat(file)).mtimeMs))
    ).toEqual(mtimes)
    await rm(promptPath)
    regenerateConfigSync(options, config)
    expect(await Promise.all(paths.map((file) => readFile(file, 'utf8')))).toEqual(
      contents
    )
  } finally {
    release.resolve()
    writer.mockRestore()
    projectLoad.mockRestore()
    await loader.cleanup()
    await server.close()
    servers.splice(servers.indexOf(server), 1)
    await writeFile(configSpacePath, original)
  }
}, 10_000)

test('optimizes the core singleton with context-bearing ThestralUI packages', async () => {
  const server = await createServer({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    server: {
      middlewareMode: true,
    },
    plugins: [
      thestraluiPlugin({
        config: 'thestralui.config.ts',
        components: ['thestralui', 'thestralui/sheet'],
        disable: true,
        useReactNativeWebLite: true,
      }),
    ],
  })
  servers.push(server)

  expect(server.config.optimizeDeps.include).toEqual(
    expect.arrayContaining([
      'thestralui',
      'thestralui/gradient',
      'thestralui/styling',
      'thestralui/compiled',
      'thestralui/toast',
      'thestralui/animations/css',
      '@thestralui/web/animated-number',
      'thestralui/sheet',
      '@react-native/normalize-color',
    ])
  )
  expect(server.config.resolve.dedupe).toEqual(
    expect.arrayContaining([
      'thestralui',
      'thestralui/styling',
      'thestralui/compiled',
      'thestralui/toast',
      'thestralui/animations/css',
    ])
  )
  expect(server.config.ssr.noExternal).toEqual(
    expect.arrayContaining([
      expect.any(RegExp),
      'thestralui',
      'react-native',
      'react-native-web',
    ])
  )
})

test('evaluates config and components through the app resolver and invalidates HMR', async () => {
  ;(globalThis as any).__thestraluiFixtureOwnedEvaluation = []
  ;(globalThis as any).__thestraluiFixtureEvaluationOrder = []
  const server = await createServer({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    define: {
      'process.env.VITE_ENVIRONMENT': JSON.stringify('client'),
    },
    server: {
      middlewareMode: true,
    },
    environments: {
      [THESTRALUI_EVALUATION_ENVIRONMENT]: {
        resolve: {
          noExternal: ['@thestralui/user-no-external-fixture'],
        },
      },
    },
    resolve: {
      alias: fixtureAliases,
    },
    plugins: [
      ...environmentSpecificCompilerPlugins('serve'),
      ...fixturePlugins(undefined, true),
      fixtureTransformProbePlugin(),
      thestraluiPlugin({
        components: directPackageFixtureComponents,
        disableWatchThestralUIConfig: false,
      }),
    ],
  })
  servers.push(server)

  const clientEnvironment = server.environments.client
  const evaluationEnvironment = server.environments[THESTRALUI_EVALUATION_ENVIRONMENT]
  expect(
    clientEnvironment.config.define?.['process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL']
  ).toBeUndefined()
  expect(evaluationEnvironment.config.define?.['process.env.VITE_ENVIRONMENT']).toBe(
    JSON.stringify('ssr')
  )
  expect(isRunnableDevEnvironment(evaluationEnvironment)).toBe(true)
  if (!isRunnableDevEnvironment(evaluationEnvironment)) {
    throw new Error('Expected a runnable ThestralUI evaluation environment')
  }
  const resolvedCorePlugins = server.config.environments[
    THESTRALUI_EVALUATION_ENVIRONMENT
  ].plugins.filter((plugin) => isEvaluationCorePluginName(plugin.name))
  const evaluationCorePlugins = evaluationEnvironment.plugins.filter((plugin) =>
    isEvaluationCorePluginName(plugin.name)
  )
  expect(evaluationCorePlugins.length).toBeGreaterThan(0)
  expect(evaluationCorePlugins).toHaveLength(resolvedCorePlugins.length)
  expect(
    evaluationCorePlugins.every((plugin) => resolvedCorePlugins.includes(plugin))
  ).toBe(true)

  const loader = createViteThestralUILoader()
  loader.setEnvironment(evaluationEnvironment)
  const componentResolution =
    await evaluationEnvironment.pluginContainer.resolveId('@fixture/components')
  const clientResolution =
    await clientEnvironment.pluginContainer.resolveId('@fixture/conditional')
  const compilerResolution =
    await evaluationEnvironment.pluginContainer.resolveId('@fixture/conditional')

  expect(componentResolution?.id).toBe(componentEntryPath)
  expect(clientResolution?.id).toBe(compilerResolution?.id)
  expect(clientResolution?.id).toMatch(/browser\.ts$/)
  const directConfigResolution = await evaluationEnvironment.pluginContainer.resolveId(
    path.join(fixtureRoot, 'thestralui.config.ts')
  )
  expect(directConfigResolution?.id).toBe(path.join(fixtureRoot, 'thestralui.config.ts'))
  const inlinePackageResolution = await evaluationEnvironment.pluginContainer.resolveId(
    'thestralui/presets/v6',
    directConfigResolution!.id
  )
  const sliderResolution = await evaluationEnvironment.pluginContainer.resolveId(
    'thestralui/slider',
    directConfigResolution!.id
  )
  const thestraluiResolution = await evaluationEnvironment.pluginContainer.resolveId(
    'thestralui',
    directConfigResolution!.id
  )
  const buttonResolution = await evaluationEnvironment.pluginContainer.resolveId(
    'thestralui/unstyled',
    directConfigResolution!.id
  )
  const compilerConditionResolution =
    await evaluationEnvironment.pluginContainer.resolveId(
      '@thestralui/compiler-condition-fixture',
      directConfigResolution!.id
    )
  const userNoExternalResolution = await evaluationEnvironment.pluginContainer.resolveId(
    '@thestralui/user-no-external-fixture',
    directConfigResolution!.id
  )
  expect(evaluationEnvironment.config.resolve.noExternal).toEqual(
    expect.arrayContaining([
      '@thestralui/compiler-condition-fixture',
      '@thestralui/user-no-external-fixture',
    ])
  )
  const externalPackages = evaluationEnvironment.config.resolve.external
  expect(externalPackages).not.toContain('@thestralui/compiler-condition-fixture')
  expect(externalPackages).not.toContain('@thestralui/user-no-external-fixture')
  const manifest = fixtureRequire.resolve('thestralui/package.json')
  const publishedEntry = (key: string) => {
    const route = fixtureRequire(manifest).exports[key]
    const target = route['thestralui-compiler'] ?? route.browser ?? route.import
    return path.resolve(
      path.dirname(manifest),
      typeof target === 'string' ? target : target.import
    )
  }
  expect(inlinePackageResolution?.id).toBe(publishedEntry('./presets/v6'))
  expect(inlinePackageResolution?.external).not.toBe(true)
  expect(sliderResolution?.id).toBe(publishedEntry('./slider'))
  expect(sliderResolution?.external).not.toBe(true)
  expect(thestraluiResolution?.id).toBe(publishedEntry('.'))
  expect(thestraluiResolution?.external).not.toBe(true)
  expect(buttonResolution?.id).toBe(publishedEntry('./unstyled'))
  expect(buttonResolution?.external).not.toBe(true)
  expect(compilerConditionResolution?.id).toMatch(
    /\/compiler-condition-fixture\/compiler\.mjs$/
  )
  expect(compilerConditionResolution?.external).not.toBe(true)
  expect(userNoExternalResolution?.id).toMatch(/\/user-no-external-fixture\/index\.mjs$/)
  expect(userNoExternalResolution?.external).not.toBe(true)
  expect(externalPackages).toContain('@thestralui/evaluation-fixture')
  expect(externalPackages).toContain('@thestralui/palettes')
  expect(externalPackages).not.toContain('thestralui')
  expect(externalPackages).not.toContain('@thestralui/presets')
  expect(externalPackages).not.toContain('thestralui/unstyled')
  expect(externalPackages).not.toContain(
    fixtureRequire('@thestralui/core/package.json').name
  )
  expect(externalPackages).not.toContain('thestralui/slider')
  expect(externalPackages).not.toContain(
    fixtureRequire('@thestralui/web/package.json').name
  )
  expect(externalPackages).not.toContain('@fixture/conditional')
  const compilerConditionModule = await evaluationEnvironment.runner.import(
    compilerConditionResolution!.id
  )
  const userNoExternalModule = await evaluationEnvironment.runner.import(
    userNoExternalResolution!.id
  )
  expect(compilerConditionModule.resolution).toBe('compiler-condition')
  expect(compilerConditionModule.modulePath).toMatch(
    /\/compiler-condition-fixture\/compiler\.mjs$/
  )
  expect(userNoExternalModule.resolution).toBe('user-no-external')
  expect(userNoExternalModule.modulePath).toMatch(
    /\/user-no-external-fixture\/index\.mjs$/
  )
  const directConfigModule = await evaluationEnvironment.runner.import(
    directConfigResolution!.id
  )
  expect(directConfigModule.compilerResolution).toBe(
    'browser:workspace-v1:user-plugin:serve-only'
  )
  expect(
    evaluationEnvironment.plugins.filter((plugin) => plugin.name === 'one:tsconfig-paths')
  ).toHaveLength(1)
  expect(directConfigModule.oneTsconfigPathsOrder).toBe('pre')
  expect(directConfigModule.packageExportResolution).toBe('package-export-esm')
  expect(directConfigModule.packageExportPath).toMatch(
    /\.evaluation-fixture-runtime\/\d+\/esm\/value\.mjs$/
  )
  expect(directConfigModule.sliderIntervalDisabled).toBe('1')
  expect(directConfigModule.viteEnvironment).toBe('ssr')
  expect(directConfigModule.sliderModuleLoaded).toBe(true)
  expect(directConfigModule.sliderResolution).toEqual({
    id: sliderResolution?.id,
    external: false,
  })
  expect(directConfigModule.thestraluiBarrelLoaded).toBe(true)
  expect(directConfigModule.thestraluiResolution).toEqual({
    id: thestraluiResolution?.id,
    external: false,
  })
  expect(process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL).toBeUndefined()
  expect((globalThis as any).__thestraluiFixturePackageExportPath).toMatch(
    /\.evaluation-fixture-runtime\/\d+\/esm\/value\.mjs$/
  )
  expect((globalThis as any).__thestraluiFixtureMetroFallbackUsed).toBeUndefined()
  expect((directConfigModule.default as any).media.sm).toEqual({ minWidth: 16 })
  expect(directConfigModule.evaluationPluginNames).toContain('vite:import-analysis')

  const firstEvaluation = await loader.evaluateProjectModules({
    config: 'thestralui.config.ts',
    components: directPackageFixtureComponents,
  })
  expect(firstEvaluation.config.module.compilerResolution).toBe(
    'browser:workspace-v1:user-plugin:serve-only'
  )
  expect((firstEvaluation.components[1].module.default as any).compilerResolution).toBe(
    'browser:workspace-v1:user-plugin:serve-only'
  )
  expect(firstEvaluation.components[2].module.Slider).toBeTruthy()
  expect(firstEvaluation.components[3].module.useButton).toBeTruthy()
  expect((globalThis as any).__thestraluiFixtureEvaluationOrder).toEqual([
    'config',
    'component',
  ])
  const evaluationProbe = (globalThis as any).__thestraluiFixtureOwnedEvaluation
  expect(
    evaluationProbe.filter((entry: string) => entry === 'one:resolve:thestralui:config')
  ).toHaveLength(1)
  expect(
    evaluationProbe.filter(
      (entry: string) => entry === 'one:resolve:thestralui:component'
    )
  ).toHaveLength(1)
  expect(
    evaluationProbe.filter((entry: string) => entry === 'one:load:thestralui')
  ).toHaveLength(1)
  const evaluationPluginNames = directConfigModule.evaluationPluginNames as string[]
  expect(evaluationPluginNames.filter((name) => name === 'one:compiler')).toHaveLength(1)
  expect(
    evaluationPluginNames.filter((name) => name === 'one:compiler-css-to-js')
  ).toHaveLength(1)
  expect(
    evaluationPluginNames.filter((name) => name.includes('import-analysis'))
  ).toHaveLength(1)
  expect(evaluationPluginNames.filter((name) => name === 'alias')).toHaveLength(1)
  expect(
    evaluationPluginNames.filter((name) =>
      ['vite:resolve-dev', 'builtin:vite-resolve'].includes(name)
    )
  ).toHaveLength(1)
  expect(
    evaluationPluginNames.filter((name) => name === 'fixture-serve-resolver:environment')
  ).toHaveLength(1)
  expect(evaluationPluginNames).not.toContain('fixture-build-resolver:environment')
  expect(evaluationPluginNames).not.toContain('thestralui')
  expect(evaluationPluginNames).not.toContain('thestralui-extract')
  expect(evaluationPluginNames).not.toContain('thestralui-rnw-lite')
  expect(evaluationPluginNames.some((name) => name.startsWith('native:'))).toBe(false)
  expect((globalThis as any).__thestraluiFixtureOneConfigLifecycles).toEqual([
    'one:compiler:config',
    'one:compiler-css-to-js:config',
    'one:compiler:configResolved',
    'one:compiler-css-to-js:configResolved',
  ])
  expect((globalThis as any).__thestraluiFixtureOneTransformEnvironments).toBeUndefined()

  const firstTransform = await clientEnvironment.transformRequest('/src/App.tsx')
  expect(firstTransform?.code).toBeTruthy()
  expect(firstTransform?.code).toContain('className')
  const cssRequest = firstTransform?.code.match(/import "([^"]+\.thestralui\.css)"/)?.[1]
  expect(cssRequest).toBeTruthy()
  const firstCss = await clientEnvironment.transformRequest(cssRequest!)
  expectMediaPaddingCss(firstCss?.code, 16)
  const compiledTransform = await clientEnvironment.transformRequest('/src/Compiled.jsx')
  expect(compiledTransform?.code).toMatch(/\("div",\s*\{\s*className:\s*"[^"]+"/)
  expect(compiledTransform?.code).toMatch(/["']data-compiled["']:\s*["']yes["']/)
  const compiledCssRequest = compiledTransform?.code.match(
    /import "([^"]+\.thestralui\.css)"/
  )?.[1]
  expect(compiledCssRequest).toBeTruthy()
  const compiledCss = await clientEnvironment.transformRequest(compiledCssRequest!)
  expect(compiledCss?.code).toMatch(/\(\s*(?:width\s*>=|min-width\s*:)\s*16px\s*\)/)
  expect(compiledCss?.code).toMatch(/padding\s*:\s*7px/)
  const absoluteCssRequest = `${fixtureRoot}/src/App.tsx.thestralui.css`
  const queryResolution = await clientEnvironment.pluginContainer.resolveId(
    `${absoluteCssRequest}?direct`
  )
  expect(queryResolution?.id).toBe(`${absoluteCssRequest}?direct`)
  const ssrEnvironment = server.environments.ssr
  expect(ssrEnvironment).toBeTruthy()
  if (!ssrEnvironment) {
    throw new Error('Expected an SSR environment')
  }
  expect(
    ssrEnvironment.config.define?.['process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL']
  ).toBeUndefined()
  const firstSsrTransform = await ssrEnvironment.transformRequest('/src/App.tsx')
  expect(firstSsrTransform?.code).toBeTruthy()
  const compiledSsrTransform = await ssrEnvironment.transformRequest('/src/Compiled.jsx')
  expect(compiledSsrTransform?.code).toMatch(/\("div",\s*\{\s*className:\s*"[^"]+"/)
  expect(compiledSsrTransform?.code).not.toContain('.thestralui.css')
  await Promise.all([
    clientEnvironment.waitForRequestsIdle(),
    ssrEnvironment.waitForRequestsIdle(),
  ])
  const initialTransformVisits = { ...getTransformVisits() }
  expect(initialTransformVisits.client).toBeGreaterThan(0)
  expect(initialTransformVisits.ssr).toBeGreaterThan(0)
  const oneTransformEnvironments = (globalThis as any)
    .__thestraluiFixtureOneTransformEnvironments as string[]
  expect(oneTransformEnvironments).toContain('one:compiler:client')
  expect(oneTransformEnvironments).toContain('one:compiler-css-to-js:client')
  expect(oneTransformEnvironments).toContain('one:compiler:ssr')
  expect(oneTransformEnvironments).toContain('one:compiler-css-to-js:ssr')
  expect(oneTransformEnvironments.some((entry) => entry.endsWith(':thestralui'))).toBe(
    false
  )

  const originalResolution = await readFile(resolutionPath, 'utf8')
  const originalConfigSpace = await readFile(configSpacePath, 'utf8')
  const sendSpy = vi.spyOn(server.ws, 'send')
  const getHmrEvents = () =>
    (sendSpy.mock.calls as [string | HotPayload, ...unknown[]][])
      .map(([payload]) => payload)
      .filter((payload) => typeof payload !== 'string')
      .filter((payload) => payload.type === 'full-reload' || payload.type === 'update')
  const getCompilerReloads = () =>
    getHmrEvents().filter(
      (payload) => payload.type === 'full-reload' && payload.triggeredBy
    )
  const expectValidNonCompilerEvents = () => {
    const events = getHmrEvents().filter(
      (payload) => !(payload.type === 'full-reload' && payload.triggeredBy)
    )
    expect(events.length, JSON.stringify(events, null, 2)).toBeLessThanOrEqual(1)
    for (const payload of events) {
      if (payload.type === 'full-reload') {
        expect(payload).toEqual({ type: 'full-reload', path: '*' })
      } else {
        expect(payload.updates.length).toBeGreaterThan(0)
        for (const update of payload.updates) {
          expect(update).toEqual(
            expect.objectContaining({
              type: expect.stringMatching(/^(?:js|css)-update$/),
              path: expect.any(String),
              acceptedPath: expect.any(String),
              timestamp: expect.any(Number),
            })
          )
        }
      }
    }
  }
  try {
    const configUpdateFinished = waitForFileChange(
      server,
      configSpacePath,
      'config dependency update'
    )
    await writeFile(configSpacePath, originalConfigSpace.replace('1', '3'))
    await configUpdateFinished

    await vi.waitFor(() => {
      expect(getCompilerReloads()).toHaveLength(1)
    })

    const configUpdatedTransform =
      await clientEnvironment.transformRequest('/src/App.tsx')
    const configUpdatedSsrTransform =
      await ssrEnvironment.transformRequest('/src/App.tsx')
    const configUpdatedCss = await clientEnvironment.transformRequest(cssRequest!)
    expect(configUpdatedTransform?.code).toBeTruthy()
    expect(configUpdatedSsrTransform?.code).toBeTruthy()
    expect(configUpdatedCss?.code).not.toBe(firstCss?.code)
    expectMediaPaddingCss(configUpdatedCss?.code, 18)
    await Promise.all([
      clientEnvironment.waitForRequestsIdle(),
      ssrEnvironment.waitForRequestsIdle(),
    ])
    const configUpdatedTransformVisits = { ...getTransformVisits() }
    expect(configUpdatedTransformVisits.client).toBeGreaterThan(
      initialTransformVisits.client
    )
    expect(configUpdatedTransformVisits.ssr).toBeGreaterThan(initialTransformVisits.ssr)
    expect(getCompilerReloads()).toEqual([
      {
        type: 'full-reload',
        path: '*',
        triggeredBy: configSpacePath,
      },
    ])
    expectValidNonCompilerEvents()

    sendSpy.mockClear()
    const changed = originalResolution
      .replace('workspace-v1', 'workspace-v2')
      .replace('13', '17')
    const updateFinished = waitForFileChange(
      server,
      resolutionPath,
      'shared dependency update'
    )
    await writeFile(resolutionPath, changed)
    await updateFinished

    await vi.waitFor(() => {
      expect(getCompilerReloads()).toHaveLength(1)
    })

    const updatedEvaluation = await loader.evaluateProjectModules({
      config: 'thestralui.config.ts',
      components: fixtureComponents,
    })
    expect(updatedEvaluation.config.module.compilerResolution).toBe(
      'browser:workspace-v2:user-plugin:serve-only'
    )
    expect(
      (updatedEvaluation.components[1].module.default as any).compilerResolution
    ).toBe('browser:workspace-v2:user-plugin:serve-only')

    const updatedTransform = await clientEnvironment.transformRequest('/src/App.tsx')
    const updatedSsrTransform = await ssrEnvironment.transformRequest('/src/App.tsx')
    expect(updatedTransform?.code).toBeTruthy()
    expect(updatedSsrTransform?.code).toBeTruthy()
    const updatedCss = await clientEnvironment.transformRequest(cssRequest!)
    expect(updatedCss?.code).not.toBe(configUpdatedCss?.code)
    expectMediaPaddingCss(updatedCss?.code, 22)
    await Promise.all([
      clientEnvironment.waitForRequestsIdle(),
      ssrEnvironment.waitForRequestsIdle(),
    ])
    const updatedTransformVisits = getTransformVisits()
    expect(updatedTransformVisits.client).toBeGreaterThan(
      configUpdatedTransformVisits.client
    )
    expect(updatedTransformVisits.ssr).toBeGreaterThan(configUpdatedTransformVisits.ssr)
    expect(getCompilerReloads()).toEqual([
      {
        type: 'full-reload',
        path: '*',
        triggeredBy: resolutionPath,
      },
    ])
    expectValidNonCompilerEvents()
  } finally {
    const restoreFinished = waitForFileChange(
      server,
      resolutionPath,
      'shared dependency restore'
    )
    await writeFile(resolutionPath, originalResolution)
    await restoreFinished
    const restoreConfigFinished = waitForFileChange(
      server,
      configSpacePath,
      'config dependency restore'
    )
    await writeFile(configSpacePath, originalConfigSpace)
    await restoreConfigFinished
  }

  expect(await readdir(path.join(fixtureRoot, '.thestralui'))).toEqual([
    'prompt.md',
    'thestralui.config.json',
  ])
}, 30_000)

test('evaluates the same fixture during a production build without legacy bundles', async () => {
  const lifecycle: LifecycleCounts = {
    options: 0,
    buildStart: 0,
    buildEnd: 0,
    closeBundle: 0,
  }
  ;(globalThis as any).__thestraluiFixtureOwnedEvaluation = []
  const result = await build({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    resolve: {
      alias: fixtureAliases,
    },
    plugins: [
      ...environmentSpecificCompilerPlugins(),
      ...fixturePlugins(lifecycle, true),
      thestraluiPlugin({
        config: '#fixture-config',
        components: directPackageFixtureComponents,
      }),
    ],
    build: {
      write: false,
      lib: {
        entry: path.join(fixtureRoot, 'src/App.tsx'),
        formats: ['es'],
      },
    },
  })

  const buildOutput = getBuildOutput(result)

  expect(buildOutput).toContain('browser:workspace-v1:user-plugin:build-only')
  expect(buildOutput).not.toContain('serve-only')
  expectMediaPaddingCss(buildOutput, 21)
  expect(buildOutput).not.toContain('var(--c-space-fixture)')
  const evaluationProbe = (globalThis as any).__thestraluiFixtureOwnedEvaluation
  const evaluationPluginNames = (globalThis as any).__thestraluiFixtureOwnedPluginNames
  expect(evaluationProbe).toContain('resolve:build')
  expect(evaluationProbe).toContain('import:config')
  expect(evaluationProbe).toContain('one:resolve:thestralui:config')
  expect(evaluationProbe).toContain('one:resolve:thestralui:component')
  expect(evaluationProbe).toContain('one:load:thestralui')
  expect(evaluationProbe).not.toContain('resolve:serve')
  expect(evaluationProbe.indexOf('resolve:build')).toBeLessThan(
    evaluationProbe.indexOf('import:config')
  )
  expect(
    evaluationPluginNames.filter((name: string) => name.includes('import-analysis'))
  ).toHaveLength(1)
  for (const name of ['alias', 'vite:import-analysis']) {
    expect(
      evaluationPluginNames.filter((pluginName: string) => pluginName === name)
    ).toHaveLength(1)
  }
  expect(
    evaluationPluginNames.filter((name: string) =>
      ['vite:resolve-dev', 'builtin:vite-resolve'].includes(name)
    )
  ).toHaveLength(1)
  expect(evaluationPluginNames).not.toContain('vite:build-import-analysis')
  expect(
    evaluationPluginNames.some((name: string) => name.includes('load-fallback'))
  ).toBe(false)
  expect(
    evaluationPluginNames.filter(
      (name: string) => name === 'fixture-build-resolver:environment'
    )
  ).toHaveLength(1)
  expect(evaluationPluginNames).not.toContain('fixture-serve-resolver:environment')
  expect(
    evaluationPluginNames.filter((name: string) => name === 'one:tsconfig-paths')
  ).toHaveLength(1)
  expect(evaluationPluginNames).toContain('one:compiler')
  expect(evaluationPluginNames).toContain('one:compiler-css-to-js')
  expect((globalThis as any).__thestraluiFixtureTsconfigPathsContext).toBe('thestralui')
  expect((globalThis as any).__thestraluiFixtureOneTsconfigPathsOrder).toBe('pre')
  expect((globalThis as any).__thestraluiFixturePackageExportPath).toMatch(
    /\.evaluation-fixture-runtime\/\d+\/esm\/value\.mjs$/
  )
  expect((globalThis as any).__thestraluiFixturePackageExportResolution).toBe(
    'package-export-esm'
  )
  expect((globalThis as any).__thestraluiFixtureSliderIntervalDisabled).toBe('1')
  expect((globalThis as any).__thestraluiFixtureSliderModuleLoaded).toBe(true)
  expect((globalThis as any).__thestraluiFixtureSliderResolution).toEqual({
    id: expect.stringMatching(/\/thestralui\/dist\/esm\/entries\/slider\.mjs$/),
    external: false,
  })
  expect((globalThis as any).__thestraluiFixtureThestralUIBarrelLoaded).toBe(true)
  expect(process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL).toBeUndefined()
  expect((globalThis as any).__thestraluiFixtureMetroFallbackUsed).toBeUndefined()
  expect(lifecycle).toEqual({
    options: 1,
    buildStart: 1,
    buildEnd: 1,
    closeBundle: 1,
  })
  expect(await readdir(path.join(fixtureRoot, '.thestralui'))).toEqual([
    'prompt.md',
    'thestralui.config.json',
  ])
})

test('keeps the owned runner alive across concurrent builds sharing one plugin', async () => {
  const originalConfigSpace = await readFile(configSpacePath, 'utf8')
  const slowOutDir = path.join(fixtureRoot, '.concurrent-slow')
  const fastOutDir = path.join(fixtureRoot, '.concurrent-fast')
  const afterCleanupOutDir = path.join(fixtureRoot, '.concurrent-after')
  let holdSlowTransform = true
  let thirdBuildPassedCleanup = false
  let markSlowTransformStarted!: () => void
  let releaseSlowTransform!: () => void
  let markCleanupStarted!: () => void
  let releaseCleanup!: () => void
  let markThirdBuildStarted!: () => void
  let markThirdBuildPassedCleanup!: () => void
  const slowTransformStarted = new Promise<void>((resolve) => {
    markSlowTransformStarted = resolve
  })
  const slowTransformRelease = new Promise<void>((resolve) => {
    releaseSlowTransform = resolve
  })
  const cleanupStarted = new Promise<void>((resolve) => {
    markCleanupStarted = resolve
  })
  const cleanupRelease = new Promise<void>((resolve) => {
    releaseCleanup = resolve
  })
  const thirdBuildStarted = new Promise<void>((resolve) => {
    markThirdBuildStarted = resolve
  })
  const thirdBuildPassedCleanupPromise = new Promise<void>((resolve) => {
    markThirdBuildPassedCleanup = resolve
  })

  const slowTransformGate: Plugin = {
    name: 'fixture-concurrent-build-gate',
    enforce: 'pre',
    buildStart: {
      order: 'pre',
      sequential: true,
      handler() {
        if (this.environment.config.build.outDir === afterCleanupOutDir) {
          markThirdBuildStarted()
        }
      },
    },
    resolveId() {
      const environment = this.environment as any
      if (
        environment.name === THESTRALUI_EVALUATION_ENVIRONMENT &&
        !environment.__thestraluiFixtureClosePatched
      ) {
        environment.__thestraluiFixtureClosePatched = true
        const close = environment.close.bind(environment)
        environment.close = async () => {
          markCleanupStarted()
          await cleanupRelease
          await close()
        }
      }
    },
    transform: {
      order: 'pre',
      async handler(_source, id) {
        if (
          holdSlowTransform &&
          this.environment.config.build.outDir === slowOutDir &&
          path.resolve(id.split('?')[0]) === appPath
        ) {
          holdSlowTransform = false
          markSlowTransformStarted()
          await slowTransformRelease
        }
      },
    },
  }
  const releaseAfterThestralUIBuildEnd: Plugin = {
    name: 'fixture-release-concurrent-build',
    buildStart: {
      order: 'post',
      sequential: true,
      handler() {
        if (this.environment.config.build.outDir === afterCleanupOutDir) {
          thirdBuildPassedCleanup = true
          markThirdBuildPassedCleanup()
        }
      },
    },
    buildEnd: {
      order: 'post',
      sequential: true,
      handler() {
        if (this.environment.config.build.outDir === fastOutDir) {
          releaseSlowTransform()
        }
      },
    },
  }
  const sharedPlugins = [
    slowTransformGate,
    ...fixturePlugins(),
    thestraluiPlugin({
      config: '#fixture-config',
      components: fixtureComponents,
    }),
    releaseAfterThestralUIBuildEnd,
  ]
  const runBuild = (outDir: string) =>
    build({
      configFile: false,
      root: fixtureRoot,
      logLevel: 'silent',
      resolve: {
        alias: fixtureAliases,
      },
      plugins: sharedPlugins,
      build: {
        outDir,
        write: false,
        lib: {
          entry: appPath,
          formats: ['es'],
        },
      },
    })

  try {
    const slowBuild = runBuild(slowOutDir)
    await slowTransformStarted
    const fastBuild = runBuild(fastOutDir)
    const fastResult = await fastBuild
    await cleanupStarted

    await writeFile(configSpacePath, originalConfigSpace.replace('1', '4'))
    const afterCleanupBuild = runBuild(afterCleanupOutDir)
    await thirdBuildStarted
    expect(thirdBuildPassedCleanup).toBe(false)
    releaseCleanup()
    await thirdBuildPassedCleanupPromise

    const [slowResult, afterCleanupResult] = await Promise.all([
      slowBuild,
      afterCleanupBuild,
    ])

    for (const result of [slowResult, fastResult]) {
      const output = getBuildOutput(result)
      expect(output).toContain('className')
      expect(output).not.toContain('var(--c-space-fixture)')
      expectMediaPaddingCss(output, 21)
    }

    const rebuiltOutput = getBuildOutput(afterCleanupResult)
    expectMediaPaddingCss(rebuiltOutput, 24)
  } finally {
    releaseSlowTransform()
    releaseCleanup()
    await writeFile(configSpacePath, originalConfigSpace)
  }
}, 30_000)

test('isolates extraction caches and rebuilds CSS for a config-only dependency', async () => {
  const originalConfigSpace = await readFile(configSpacePath, 'utf8')
  const watcher = await build({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    resolve: {
      alias: fixtureAliases,
    },
    plugins: [
      ...fixturePlugins(),
      thestraluiPlugin({
        config: '#fixture-config',
        components: fixtureComponents,
      }),
    ],
    build: {
      outDir: watchOutputRoot,
      emptyOutDir: true,
      watch: {},
      lib: {
        entry: path.join(fixtureRoot, 'src/App.tsx'),
        formats: ['es'],
      },
    },
  })

  if (Array.isArray(watcher) || !('on' in watcher)) {
    throw new Error('Expected a Vite build watcher')
  }

  try {
    await waitForWatchBuild(watcher)
    const firstCss = await readBuiltCss(watchOutputRoot)
    expectMediaPaddingCss(firstCss, 21)

    const rebuildFinished = waitForWatchBuild(watcher)
    await writeFile(configSpacePath, originalConfigSpace.replace('1', '4'))
    await rebuildFinished

    const updatedCss = await readBuiltCss(watchOutputRoot)
    expectMediaPaddingCss(updatedCss, 24)
    expect(updatedCss).not.toBe(firstCss)
  } finally {
    await watcher.close()
    await writeFile(configSpacePath, originalConfigSpace)
  }
}, 20_000)

test('published declarations typecheck for a package consumer', async () => {
  const consumerPath = path.resolve(__dirname, 'types/consumer.ts')
  const configPath = path.resolve(__dirname, 'types/tsconfig.generated.json')
  const config = JSON.stringify({
    compilerOptions: {
      allowSyntheticDefaultImports: true,
      module: 'ESNext',
      moduleResolution: 'Bundler',
      noEmit: true,
      skipLibCheck: true,
      strict: true,
      target: 'ES2022',
    },
    files: [consumerPath],
  })
  const api = new API({
    cwd: __dirname,
    fs: {
      readFile: (file) => (file === configPath ? config : undefined),
      fileExists: (file) => (file === configPath ? true : undefined),
    },
  })
  const snapshot = await api.updateSnapshot({ openProjects: [configPath] })
  try {
    const program = snapshot.getProject(configPath)?.program
    if (!program) throw new Error('TypeScript did not load the declaration fixture')
    const diagnostics = [
      ...(await program.getConfigFileParsingDiagnostics()),
      ...(await program.getProgramDiagnostics()),
      ...(await program.getGlobalDiagnostics()),
      ...(await program.getSemanticDiagnostics()),
    ].filter((diagnostic) => diagnostic.category === DiagnosticCategory.Error)
    expect(
      diagnostics.map(
        (diagnostic) =>
          `${diagnostic.fileName || configPath}:${diagnostic.pos} ${diagnostic.text}`
      )
    ).toEqual([])
  } finally {
    await snapshot.dispose()
    await api.close()
  }

  const pluginTypes = await readFile(
    path.resolve(__dirname, '../types/plugin.d.ts'),
    'utf8'
  )
  const loaderTypes = await readFile(
    path.resolve(__dirname, '../types/loadThestralUI.d.ts'),
    'utf8'
  )
  expect(pluginTypes).toContain('@thestralui/compiler')
  expect(loaderTypes).toContain('createViteThestralUILoader')
  expect(loaderTypes).not.toContain('export declare function getThestralUIOptions')
})

test('published ESM loader reads the CommonJS static runtime', async () => {
  const loaderPath = path.resolve(__dirname, '../dist/esm/loadThestralUI.mjs')
  await access(loaderPath)

  const { stdout } = await execFileAsync(process.execPath, [
    '--input-type=module',
    '--eval',
    `
      import { createViteThestralUILoader } from ${JSON.stringify(pathToFileURL(loaderPath).href)}
      const loader = createViteThestralUILoader({ disable: true })
      const options = await loader.loadThestralUIBuildConfig()
      process.stdout.write(JSON.stringify({ disable: options.disable, platform: options.platform }))
    `,
  ])

  expect(JSON.parse(stdout)).toEqual({ disable: true, platform: 'web' })
})

test('does not poison external CJS modules in the evaluation runner across multiple evaluated-graph file edits (#4380)', async () => {
  const originalApp = await readFile(appPath, 'utf8')
  const originalResolution = await readFile(resolutionPath, 'utf8')
  const cjsOnlyPkgDir = path.join(fixtureRoot, 'node_modules/cjs-only-fixture')
  await mkdir(cjsOnlyPkgDir, { recursive: true })
  await writeFile(
    path.join(cjsOnlyPkgDir, 'package.json'),
    JSON.stringify({ name: 'cjs-only-fixture', version: '1.0.0', main: 'index.js' })
  )
  await writeFile(
    path.join(cjsOnlyPkgDir, 'index.js'),
    `module.exports = { CjsBox: function CjsBox() { return null }, cjsTag: 'ok' }\n`
  )
  const server = await createServer({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    server: {
      middlewareMode: true,
    },
    resolve: {
      alias: fixtureAliases,
    },
    plugins: [
      ...fixturePlugins(),
      thestraluiPlugin({
        config: 'thestralui.config.ts',
        components: fixtureComponents,
        disableWatchThestralUIConfig: false,
      }),
    ],
  })
  servers.push(server)
  const clientEnvironment = server.environments.client
  const ssrEnvironment = server.environments.ssr!

  try {
    await writeFile(
      appPath,
      `import { Suspense } from 'react'
import { CjsBox } from 'cjs-only-fixture'
import { FixtureFrame, compilerResolution } from '@fixture/components'
import { LocalFrame } from './LocalFrame'

export function App() {
  return (
    <Suspense fallback={null}>
      <CjsBox />
      <FixtureFrame padding="sm:9px" data-resolution={compilerResolution}>
        <LocalFrame />
      </FixtureFrame>
    </Suspense>
  )
}
`
    )
    const resolutionWithCjs = `import React from 'react'\nimport cjsOnly from 'cjs-only-fixture'\n${originalResolution}\nexport const reactVersion = React.version + cjsOnly.cjsTag\n`

    // Initial compile before resolution.ts imports cjs-only-fixture, so ComponentDiscovery
    // hits evaluateModule on cjs-only-fixture before the evaluated graph ever loads it.
    const initialSsr = await ssrEnvironment.transformRequest('/src/App.tsx')
    const initialClient = await clientEnvironment.transformRequest('/src/App.tsx')
    expect(initialSsr?.code).toContain('className')
    expect(initialClient?.code).toContain('className')

    const edit1Finished = waitForFileChange(server, resolutionPath, 'first edit')
    await writeFile(
      resolutionPath,
      resolutionWithCjs.replace('workspace-v1', 'workspace-v2').replace('13', '17')
    )
    await edit1Finished
    const afterFirstSsr = await ssrEnvironment.transformRequest('/src/App.tsx')
    const afterFirstClient = await clientEnvironment.transformRequest('/src/App.tsx')
    expect(afterFirstSsr?.code).toContain('className')
    expect(afterFirstClient?.code).toContain('className')

    const edit2Finished = waitForFileChange(server, resolutionPath, 'second edit')
    await writeFile(
      resolutionPath,
      resolutionWithCjs.replace('workspace-v1', 'workspace-v3').replace('13', '19')
    )
    await edit2Finished
    const afterSecondSsr = await ssrEnvironment.transformRequest('/src/App.tsx')
    const afterSecondClient = await clientEnvironment.transformRequest('/src/App.tsx')
    expect(afterSecondSsr?.code).toContain('className')
    expect(afterSecondClient?.code).toContain('className')
  } finally {
    await server.close()
    servers.splice(servers.indexOf(server), 1)
    await writeFile(appPath, originalApp)
    await writeFile(resolutionPath, originalResolution)
    await rm(path.join(fixtureRoot, '.thestralui'), { recursive: true, force: true })
  }
}, 20_000)

test('dev server close waits for the pending compiler generation', async () => {
  const { loader, plugins } = createThestralUIPlugins({
    root: fixtureRoot,
    config: 'thestralui.config.ts',
    components: fixtureComponents,
    disableExtraction: true,
    outputCSS: path.join(watchOutputRoot, 'on-close.css'),
  })
  const server = await createServer({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'silent',
    server: { middlewareMode: true, watch: null },
    resolve: { alias: fixtureAliases },
    plugins: [...fixturePlugins(), ...plugins],
  })
  servers.push(server)
  const initial = loader.getEnvironment()
  await server.restart()
  expect(loader.getEnvironment()).not.toBe(initial)
  expect(loader.getEnvironment()).toBe(
    server.environments[THESTRALUI_EVALUATION_ENVIRONMENT]
  )

  const started = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const draining = Promise.withResolvers<void>()
  const load = Static.loadThestralUIFromModules
  const cleanup = loader.cleanup
  const writer = vi
    .spyOn(Static, 'loadThestralUIFromModules')
    .mockImplementationOnce(async (...args) => {
      started.resolve()
      await release.promise
      return load(...args)
    })
  const close = vi.spyOn(loader, 'cleanup').mockImplementation(async () => {
    draining.resolve()
    await cleanup()
  })
  const order: string[] = []
  loader.invalidate()
  const generation = loader.ensureFullConfigLoaded().then(() => order.push('written'))
  try {
    await Promise.race([started.promise, generation])
    expect(writer).toHaveBeenCalledOnce()
    const closed = server.close().then(() => order.push('closed'))
    await Promise.race([draining.promise, closed])
    release.resolve()
    await Promise.all([generation, closed])
    expect(order).toEqual(['written', 'closed'])
    expect(loader.getEnvironment()).toBeNull()
  } finally {
    release.resolve()
    writer.mockRestore()
    close.mockRestore()
    await generation
  }
})
