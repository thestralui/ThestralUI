import { compileFunction } from 'node:vm'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { Color, colorLog } from '@thestralui/cli-color'
import type {
  CLIResolvedOptions,
  CLIUserOptions,
  ThestralUIOptions,
} from '@thestralui/types'
import type { ThestralUIInternalConfig } from '@thestralui/web'
import esbuild from 'esbuild'
import fsExtra from 'fs-extra'

import { requireThestralUICore } from '../helpers/requireThestralUICore'
import { getNameToPaths, registerRequire, setRequireResult } from '../registerRequire'
import {
  type ThestralUIProjectInfo,
  getComponentStaticConfigByName,
  getBundledConfig,
  getLoadedConfig,
  hasBundledConfigChanged,
  loadComponentsSync,
  setLoadedConfig,
  writeThestralUICSS,
} from './bundleConfig'
import { getThestralUIConfigPathFromOptionsConfig } from './getThestralUIConfigPathFromOptionsConfig'
import {
  generateThestralUIThemes,
  regenerateConfig,
  regenerateConfigSync,
} from './regenerateConfig'

const nodeRequire = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)

const getFilledOptions = (propsIn: Partial<ThestralUIOptions>): ThestralUIOptions => ({
  // defaults
  platform: (process.env.THESTRALUI_TARGET as any) || 'web',
  config: 'thestralui.config.ts',
  components: ['thestralui'],
  ...(propsIn as Partial<ThestralUIOptions>),
})

let isLoadingPromise: null | Promise<any>

export async function loadThestralUI(
  propsIn: Partial<ThestralUIOptions>,
  rebuild = false
): Promise<ThestralUIProjectInfo | null> {
  if (isLoadingPromise) return await isLoadingPromise

  isLoadingPromise = (async () => {
    const props = getFilledOptions(propsIn)

    const bundleInfo = await getBundledConfig(props, rebuild)
    if (!bundleInfo) {
      throw new Error(
        `[thestralui] The config and component bundle completed without a project result`
      )
    }

    // this affects the bundled config so run it first
    await generateThemesAndLog(props, rebuild)

    // if they accidently pass in a config without createThestralUI called,call it
    const maybeThestralUIConfig = bundleInfo.thestraluiConfig as ThestralUIInternalConfig
    if (maybeThestralUIConfig && !maybeThestralUIConfig.parsed) {
      const { createThestralUI } = requireThestralUICore(props.platform || 'web')
      bundleInfo.thestraluiConfig = createThestralUI(bundleInfo.thestraluiConfig as any)
    }

    if (!hasBundledConfigChanged()) {
      return bundleInfo
    }

    await regenerateConfig(props, bundleInfo)

    return bundleInfo
  })()

  try {
    return await isLoadingPromise
  } finally {
    isLoadingPromise = null
  }
}

export type EvaluatedThestralUIModule = {
  moduleName: string
  module: Record<string, unknown>
}

export type EvaluatedThestralUIProject = {
  config: Record<string, unknown>
  components: EvaluatedThestralUIModule[]
  /**
   * Every file the host's module runner evaluated to produce this config and
   * these components, node_modules included. The compile cache stamp is hashed
   * from their bytes, so an incomplete list is worse than none: omit it and the
   * project simply gets no cache.
   */
  stampSources?: string[]
}

/**
 * Load a ThestralUI project from modules evaluated by the host bundler.
 *
 * Bundler adapters with a module runner use this boundary so aliases, package
 * conditions, and user plugins are identical between application and compiler
 * evaluation. Adapters without a module runner continue to use loadThestralUI().
 */
export async function loadThestralUIFromModules(
  propsIn: Partial<ThestralUIOptions>,
  evaluated: EvaluatedThestralUIProject
): Promise<ThestralUIProjectInfo> {
  const props = getFilledOptions(propsIn)

  await generateThemesAndLog(props)

  const configModule = evaluated.config as any
  let thestraluiConfig = (configModule.default || configModule.config || configModule) as
    | ThestralUIInternalConfig
    | { config?: ThestralUIInternalConfig }

  if (
    'config' in thestraluiConfig &&
    thestraluiConfig.config &&
    !('tokens' in thestraluiConfig)
  ) {
    thestraluiConfig = thestraluiConfig.config
  }

  if (!thestraluiConfig) {
    throw new Error(`The Vite module runner did not return a valid ThestralUI config`)
  }

  const hostCore = requireThestralUICore(props.platform || 'web')
  if (!(thestraluiConfig as ThestralUIInternalConfig).parsed) {
    thestraluiConfig = hostCore.createThestralUI(
      thestraluiConfig as any
    ) as ThestralUIInternalConfig
  } else {
    // Module runners can evaluate the config in a separate ThestralUI module
    // instance. Install the already-parsed config so host module-local state
    // matches without re-parsing it or running browser-only CSS discovery.
    hostCore.installThestralUIConfig(thestraluiConfig as ThestralUIInternalConfig)
  }

  setLoadedConfig(thestraluiConfig as ThestralUIInternalConfig)

  const components = evaluated.components.map(({ moduleName, module }) => {
    setRequireResult(moduleName, module)
    return {
      moduleName,
      nameToInfo: getComponentStaticConfigByName(moduleName, module.default ?? module),
    }
  })

  const projectInfo = {
    components,
    nameToPaths: {},
    thestraluiConfig: thestraluiConfig as ThestralUIInternalConfig,
    stampSources: evaluated.stampSources,
  } satisfies ThestralUIProjectInfo

  if (props.outputCSS) {
    await writeThestralUICSS(props.outputCSS, projectInfo.thestraluiConfig)
  }

  await regenerateConfig(props, projectInfo)

  return projectInfo
}

// debounce a bit
let waiting = false

export const generateThemesAndLog = async (options: ThestralUIOptions, force = false) => {
  if (waiting) return
  if (!options.themeBuilder) return
  try {
    waiting = true
    await new Promise((res) => {
      setTimeout(res, 30)
    })
    const didGenerate = await generateThestralUIThemes(options, force)

    // only logs when changed
    if (didGenerate) {
      const whitespaceBefore = `  `
      colorLog(
        Color.FgYellow,
        `${whitespaceBefore}➡ [thestralui] generated themes: ${relative(
          options.root || process.cwd(),
          options.themeBuilder.output
        )}`
      )

      if (options.outputCSS) {
        const loadedConfig = getLoadedConfig()
        if (loadedConfig) {
          await writeThestralUICSS(options.outputCSS, loadedConfig)
        }
      }
    }
  } finally {
    waiting = false
  }
}

const last: Record<string, ThestralUIProjectInfo | null> = {}
const lastVersion: Record<string, string> = {}

const buildConfigDependencies = new WeakMap<ThestralUIOptions, readonly string[]>()

export function getThestralUIBuildConfigDependencies(
  options: ThestralUIOptions
): readonly string[] {
  return buildConfigDependencies.get(options) ?? []
}

export type EvaluatedBuildConfigModule = {
  /** the module's exports, default included */
  exports: Record<string, unknown>
  /** every file the evaluation read, absolute or relative to the project root */
  dependencies: string[]
}

/**
 * Evaluate thestralui.build.ts. A host with its own module runner passes one of
 * these instead, so the build file goes through the same resolution as the rest
 * of the app and no second toolchain has to be running.
 */
export type BuildConfigLoader = (
  absolutePath: string,
  root: string
) => Promise<EvaluatedBuildConfigModule>

// the fallback for hosts with no module runner of their own: bundle the build
// file and its relative imports into one CJS module and run it. packages stay
// external so they resolve through node exactly as they would at require time.
const esbuildBuildConfigLoader: BuildConfigLoader = async (absolutePath, root) => {
  const result = await esbuild.build({
    entryPoints: [absolutePath],
    absWorkingDir: root,
    bundle: true,
    packages: 'external',
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    write: false,
    metafile: true,
  })

  const code = result.outputFiles[0]?.text
  if (!code) throw new Error(`No output generated for ${absolutePath}`)

  const module = { exports: {} as Record<string, unknown> }
  const projectRequire = createRequire(absolutePath)
  const fn = compileFunction(code, ['module', 'exports', 'require', 'process'], {
    filename: absolutePath,
  })
  fn(module, module.exports, projectRequire, process)

  return {
    exports: module.exports,
    dependencies: Object.keys(result.metafile.inputs),
  }
}

/**
 * Load thestralui.build.ts and its relative imports as one Node module.
 */
export async function loadThestralUIBuildConfigAsync(
  thestraluiOptions: Partial<ThestralUIOptions> | undefined,
  loadBuildConfigModule: BuildConfigLoader = esbuildBuildConfigLoader
): Promise<ThestralUIOptions> {
  const buildFilePath = thestraluiOptions?.buildFile ?? './thestralui.build.ts'
  const root = thestraluiOptions?.root || process.cwd()
  const absolutePath = resolve(root, buildFilePath)

  if (fsExtra.existsSync(absolutePath)) {
    try {
      const evaluated = await loadBuildConfigModule(absolutePath, root)

      const out = evaluated.exports.default || evaluated.exports
      if (!out || typeof out !== 'object') {
        throw new Error(`No default export found in ${buildFilePath}: ${out}`)
      }

      const loadedOptions = {
        ...thestraluiOptions,
        ...out,
      } as ThestralUIOptions
      const dependencies = evaluated.dependencies.map((file) => resolve(root, file))
      buildConfigDependencies.set(loadedOptions, dependencies)
      thestraluiOptions = loadedOptions
    } catch (err) {
      console.error(`[thestralui] Error loading ${buildFilePath}:`, err)
      throw err
    }
  }

  if (!thestraluiOptions) {
    throw new Error(
      `No thestralui build options found either via input props or at thestralui.build.ts`
    )
  }

  const options = {
    config: 'thestralui.config.ts',
    components: ['thestralui', '@thestralui/core'],
    ...thestraluiOptions,
  } as ThestralUIOptions
  const dependencies = buildConfigDependencies.get(thestraluiOptions)
  if (dependencies) buildConfigDependencies.set(options, dependencies)
  return options
}

/**
 * @deprecated Use loadThestralUIBuildConfigAsync instead to avoid EPIPE errors
 */
export function loadThestralUIBuildConfigSync(
  thestraluiOptions: Partial<ThestralUIOptions> | undefined
) {
  const buildFilePath = thestraluiOptions?.buildFile ?? './thestralui.build.ts'
  const root = thestraluiOptions?.root || process.cwd()
  const absolutePath = resolve(root, buildFilePath)
  if (fsExtra.existsSync(absolutePath)) {
    const registered = registerRequire('web', {
      ignoredModules: thestraluiOptions?.dangerouslyIgnoreStaticEvaluationModules,
    })
    try {
      const out = nodeRequire(absolutePath).default
      if (!out) {
        throw new Error(`No default export found in ${buildFilePath}: ${out}`)
      }

      thestraluiOptions = {
        ...thestraluiOptions,
        ...out,
      }
    } finally {
      registered.unregister()
    }
  }
  if (!thestraluiOptions) {
    throw new Error(
      `No thestralui build options found either via input props or at thestralui.build.ts`
    )
  }
  return {
    config: 'thestralui.config.ts',
    components: ['thestralui', '@thestralui/core'],
    ...thestraluiOptions,
  } as ThestralUIOptions
}

// loads in-process using esbuild-register
export function loadThestralUISync({
  forceExports,
  cacheKey,
  ...propsIn
}: Partial<ThestralUIOptions> & {
  forceExports?: boolean
  cacheKey?: string
}): ThestralUIProjectInfo {
  const key = JSON.stringify(propsIn)

  if (last[key] && !hasBundledConfigChanged()) {
    if (!lastVersion[key] || lastVersion[key] === cacheKey) {
      return last[key]!
    }
  }

  lastVersion[key] = cacheKey || ''

  const props = getFilledOptions(propsIn)
  const previousIsStatic = process.env.IS_STATIC
  const previousIsServer = process.env.THESTRALUI_IS_SERVER
  const previousDev = globalThis['__DEV__' as any]

  // lets shim require and avoid importing react-native + react-native-web
  // we just need to read the config around them
  process.env.IS_STATIC = 'is_static'
  process.env.THESTRALUI_IS_SERVER = 'true'

  const { unregister } = registerRequire(props.platform || 'web', {
    ignoredModules: props.dangerouslyIgnoreStaticEvaluationModules,
    nativePlatform: props.nativePlatform,
  })

  try {
    globalThis['__DEV__' as any] = process.env.NODE_ENV === 'development'
    // config
    let thestraluiConfig: ThestralUIInternalConfig | null = null
    if (propsIn.config) {
      const configPath = getThestralUIConfigPathFromOptionsConfig(
        propsIn.config,
        propsIn.root
      )
      const exp = nodeRequire(configPath)

      if (!exp) {
        throw new Error(`The ThestralUI config module did not export a value`)
      }

      thestraluiConfig = (exp['default'] ||
        exp['config'] ||
        exp) as ThestralUIInternalConfig

      if (!thestraluiConfig || !thestraluiConfig.parsed) {
        const confPath = nodeRequire.resolve(configPath)
        throw new Error(`Can't find valid config in ${confPath}:
          
  Be sure you "export default" or "export const config" the config.`)
      }

      // set up core
      if (thestraluiConfig) {
        const { createThestralUI } = requireThestralUICore(props.platform || 'web')
        createThestralUI(thestraluiConfig as any)
      }
    }

    // components
    const components = loadComponentsSync(props, forceExports)
    if (!components) {
      throw new Error(`No components loaded`)
    }
    if (process.env.DEBUG === 'thestralui') {
      console.info(`components`, components)
    }

    const info = {
      components,
      thestraluiConfig,
      nameToPaths: getNameToPaths(),
    } satisfies ThestralUIProjectInfo

    if (thestraluiConfig) {
      const { outputCSS } = props
      if (outputCSS) {
        writeThestralUICSS(outputCSS, thestraluiConfig)
      }

      regenerateConfigSync(props, info)
    }

    last[key] = {
      ...info,
      cached: true,
    }

    return info as any
  } finally {
    if (previousIsStatic === undefined) delete process.env.IS_STATIC
    else process.env.IS_STATIC = previousIsStatic
    if (previousIsServer === undefined) delete process.env.THESTRALUI_IS_SERVER
    else process.env.THESTRALUI_IS_SERVER = previousIsServer
    globalThis['__DEV__' as any] = previousDev
    unregister()
  }
}

export async function getOptions({
  root = process.cwd(),
  tsconfigPath = 'tsconfig.json',
  thestraluiOptions,
  host,
  debug,
}: Partial<CLIUserOptions> = {}): Promise<CLIResolvedOptions> {
  const dotDir = join(root, '.thestralui')
  let pkgJson = {}

  try {
    pkgJson = await fsExtra.readJSON(join(root, 'package.json'))
  } catch {
    // ok
  }

  return {
    mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    root,
    host: host || '127.0.0.1',
    pkgJson,
    debug,
    tsconfigPath,
    thestraluiOptions: {
      platform: (process.env.THESTRALUI_TARGET as any) || 'web',
      components: ['thestralui'],
      ...thestraluiOptions,
      config:
        thestraluiOptions?.config ??
        (await getDefaultThestralUIConfigPath(root, thestraluiOptions?.config)),
    },
    paths: {
      root,
      dotDir,
      conf: join(dotDir, 'thestralui.config.json'),
      types: join(dotDir, 'types.json'),
    },
  }
}

export function resolveWebOrNativeSpecificEntry(entry: string, platform?: string) {
  const workspaceRoot = resolve()
  const resolved = nodeRequire.resolve(entry, { paths: [workspaceRoot] })
  const ext = extname(resolved)
  const fileName = basename(resolved).replace(ext, '')
  const target = platform || process.env.THESTRALUI_TARGET || 'web'
  const specificExt = target === 'web' ? 'web' : 'native'
  const specificFile = join(dirname(resolved), fileName + '.' + specificExt + ext)
  if (fsExtra.existsSync(specificFile)) {
    return specificFile
  }
  return entry
}

const defaultPaths = ['thestralui.config.ts', join('src', 'thestralui.config.ts')]
let hasWarnedOnce = false

async function getDefaultThestralUIConfigPath(root: string, configPath?: string) {
  const searchPaths = [
    ...new Set(
      [configPath, ...defaultPaths].filter(Boolean).map((p) => join(root, p as string))
    ),
  ]

  for (const path of searchPaths) {
    if (await fsExtra.pathExists(path)) {
      return path
    }
  }

  if (!hasWarnedOnce) {
    hasWarnedOnce = true
    console.warn(`Warning: couldn't find thestralui.config.ts in the following paths given configuration "${configPath}":
    ${searchPaths.join(`\n  `)}
  `)
  }
}

export type { ThestralUIProjectInfo }

export async function esbuildWatchFiles(entry: string, onChanged: () => void) {
  let hasRunOnce = false

  /**
   * We're just (ab)using this as a file watcher, so bundle = true to follow paths
   * and then write: false and logLevel silent to avoid all errors
   */

  const context = await esbuild.context({
    bundle: true,
    entryPoints: [entry],
    resolveExtensions: ['.ts', '.tsx', '.js', '.mjs'],
    logLevel: 'silent',
    write: false,

    alias: {
      'react-native-web': '@thestralui/react-native-web-lite',
      'react-native': '@thestralui/react-native-web-lite',
    },

    plugins: [
      // to log what its watching:
      // {
      //   name: 'test',
      //   setup({ onResolve }) {
      //     onResolve({ filter: /.*/ }, (args) => {
      //       console.log('wtf', args.path)
      //     })
      //   },
      // },

      {
        name: `on-rebuild`,
        setup({ onEnd, onResolve }) {
          // external node modules
          let filter = /^[^./]|^\.[^./]|^\.\.[^/]/ // Must not start with "/" or "./" or "../"
          onResolve({ filter }, (args) => ({ path: args.path, external: true }))

          onEnd(() => {
            if (!hasRunOnce) {
              hasRunOnce = true
            } else {
              onChanged()
            }
          })
        },
      },
    ],
  })

  // just returns after dispose is called i think
  void context.watch()

  return () => {
    context.dispose()
  }
}
