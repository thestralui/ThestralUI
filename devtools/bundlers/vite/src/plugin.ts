import Static from '@thestralui/compiler'
import type { ThestralUIOptions, ZeroGraphReceipt } from '@thestralui/compiler'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createFilter,
  createIdResolver,
  createRunnableDevEnvironment,
  defaultClientConditions,
  defaultClientMainFields,
  resolveConfig,
} from 'vite'
import type {
  DevEnvironment,
  EnvironmentOptions,
  EnvironmentModuleNode,
  Plugin,
  PluginOption,
  ResolvedConfig,
  ViteDevServer,
} from 'vite'
import type { Environment } from 'vite'
import type { ViteThestralUILoader } from './loadThestralUI'
import {
  createViteThestralUILoader,
  THESTRALUI_EVALUATION_ENVIRONMENT,
  viteBuildConfigLoader,
} from './loadThestralUI'
import {
  createCompilerStatsReport,
  formatCompilerStatsReport,
  type CompilerModuleReport,
} from './compilerStats'
import {
  assertZeroGraph,
  buildIsland,
  createZeroRuntimeController,
  finalizeZeroCSS,
  zeroModuleKey,
  ZERO_CSS_FILENAME,
  ZERO_ISLAND_DIRNAME,
  findDevIslandFile,
  type ZeroIslandBuildContext,
  type ZeroRuntimeController,
} from './zeroRuntime'

const environmentSpecificTransformPluginNames = new Set([
  'one:compiler',
  'one:compiler-css-to-js',
])

const oneTsconfigPathsPluginName = 'one:tsconfig-paths'
const bareThestralUIPackage = /^(?:@thestralui\/[^/?#]+|thestralui)(?:[/?#]|$)/
const inlineEvaluationThestralUIPackage =
  /^(?:thestralui|@thestralui\/(?:presets|core|ui|web))(?:[/?#]|$)/
const externalizablePackageExtensions = new Set(['', '.js', '.mjs', '.cjs'])

// Export condition the compiler's evaluation environment resolves with. A
// ThestralUI package that cannot load outside an app publishes a runtime-free
// build under this key; nothing else in a user's graph ever sees it.
const THESTRALUI_COMPILER_CONDITION = 'thestralui-compiler'

// A condition only decides anything while Vite is the one resolving. Externalized
// packages are handed to node as a bare specifier, and node resolves them again
// under its own conditions, so a compiler build wins the first resolution and is
// thrown away at load time. Packages publishing one therefore have to be inlined
// into the evaluation graph. They are the cheap ones to inline by construction:
// the build exists precisely because it carries no app runtime.
function packageDeclaresCompilerCondition(packageDir: string) {
  const manifest = path.join(packageDir, 'package.json')
  if (!existsSync(manifest)) return false
  try {
    const exports = JSON.parse(readFileSync(manifest, 'utf8')).exports
    return Object.values(exports ?? {}).some((route) => {
      if (
        !route ||
        typeof route !== 'object' ||
        !(THESTRALUI_COMPILER_CONDITION in route)
      ) {
        return false
      }
      const target = route[THESTRALUI_COMPILER_CONDITION]
      // The universal compiler branch shields platform selection in a bundler.
      // Node can externalize it if its import and require graphs are identical.
      if (
        target &&
        typeof target === 'object' &&
        'import' in target &&
        'require' in target &&
        'import' in route &&
        'require' in route
      ) {
        return target.import !== route.import || target.require !== route.require
      }
      return true
    })
  } catch {
    return false
  }
}
type EvaluationNoExternal = NonNullable<EnvironmentOptions['resolve']>['noExternal']

function mergeEvaluationNoExternal(
  required: (string | RegExp)[],
  userNoExternal: EvaluationNoExternal
): EvaluationNoExternal {
  if (userNoExternal === true) return true
  if (!userNoExternal) return required
  return [
    ...required,
    ...(Array.isArray(userNoExternal) ? userNoExternal : [userNoExternal]),
  ]
}

type EvaluationResolveIdHandler = (this: any, source: string, ...args: any[]) => any
type EvaluationBarePackageResolver = (
  environment: Environment,
  source: string,
  importer?: string
) =>
  | Promise<string | { id: string; external: true } | undefined>
  | string
  | { id: string; external: true }
  | undefined

function createEvaluationResolveId(
  plugin: Plugin,
  resolveBarePackage?: EvaluationBarePackageResolver
): Plugin['resolveId'] {
  const resolveId = plugin.resolveId
  if (plugin.name !== oneTsconfigPathsPluginName || !resolveId) {
    return resolveId
  }

  const handler = (
    typeof resolveId === 'object' ? resolveId.handler : resolveId
  ) as EvaluationResolveIdHandler
  const evaluationHandler = function (this: any, source: string, ...args: any[]) {
    // One's TS-path resolver can map workspace package imports to Metro's CJS
    // directory fallbacks before Vite can apply the package exports map. Keep
    // user TS aliases in this resolver, but let ThestralUI packages use Vite's
    // normal package resolution and externalization policy.
    if (bareThestralUIPackage.test(source)) {
      const importer = typeof args[0] === 'string' ? args[0] : undefined
      return resolveBarePackage?.(this.environment, source, importer)
    }
    return Reflect.apply(handler, this, [source, ...args])
  }

  return typeof resolveId === 'object'
    ? { ...resolveId, handler: evaluationHandler }
    : evaluationHandler
}

function createEvaluationPluginFacade(
  plugin: Plugin,
  resolveBarePackage?: EvaluationBarePackageResolver
): Plugin {
  return {
    name: plugin.name,
    enforce: plugin.enforce,
    resolveId: createEvaluationResolveId(plugin, resolveBarePackage),
    load: plugin.load,
    transform: environmentSpecificTransformPluginNames.has(plugin.name)
      ? undefined
      : plugin.transform,
  }
}

const thestraluiEvaluationPluginNames = new Set([
  'thestralui',
  'thestralui-extract',
  'thestralui-rnw-lite',
])

function isEvaluationUserPlugin(plugin: Plugin) {
  return (
    !!(plugin.resolveId || plugin.load || plugin.transform) &&
    plugin.name !== 'alias' &&
    !plugin.name.startsWith('native:') &&
    !plugin.name.startsWith('vite:') &&
    !plugin.name.startsWith('builtin:vite-') &&
    !thestraluiEvaluationPluginNames.has(plugin.name)
  )
}

function isEvaluationCorePlugin(plugin: Plugin) {
  return (
    plugin.name === 'alias' ||
    plugin.name.startsWith('vite:') ||
    plugin.name.startsWith('builtin:vite-')
  )
}

function isConfiguredEvaluationPackage(source: string, packages: Set<string>) {
  const cleanSource = source.split(/[?#]/, 1)[0]
  return [...packages].some(
    (packageName) =>
      cleanSource === packageName || cleanSource.startsWith(`${packageName}/`)
  )
}

function getEvaluationPackageName(source: string | undefined) {
  if (!source) return
  const cleanSource = source.split(/[?#]/, 1)[0]
  if (
    !cleanSource ||
    cleanSource.startsWith('.') ||
    cleanSource.startsWith('#') ||
    cleanSource.startsWith('\0') ||
    path.isAbsolute(cleanSource)
  ) {
    return
  }
  if (cleanSource.startsWith('@')) {
    const [scope, name] = cleanSource.split('/')
    return scope && name ? `${scope}/${name}` : undefined
  }
  const [name] = cleanSource.split('/')
  return name && !path.extname(name) ? name : undefined
}

function scanInstalledThestralUIPackages(
  root: string,
  configuredEvaluationPackages: Set<string>
) {
  const packageRequire = createRequire(path.join(root, 'package.json'))
  // externalizable: evaluated through node, the default for a ThestralUI package.
  // compilerCondition: publishes a runtime-free build the compiler must inline
  // to keep, see packageDeclaresCompilerCondition.
  const externalizable = new Set<string>()
  const compilerCondition = new Set<string>()

  for (const modulePath of packageRequire.resolve.paths('thestralui/styling') || []) {
    const scopePath = path.join(modulePath, '@thestralui')
    if (!existsSync(scopePath)) continue
    for (const entry of readdirSync(scopePath, { withFileTypes: true })) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue
      const packageName = `@thestralui/${entry.name}`
      if (
        inlineEvaluationThestralUIPackage.test(packageName) ||
        configuredEvaluationPackages.has(packageName)
      ) {
        continue
      }
      if (packageDeclaresCompilerCondition(path.join(scopePath, entry.name))) {
        compilerCondition.add(packageName)
      } else {
        externalizable.add(packageName)
      }
    }
  }

  return { externalizable, compilerCondition }
}

function getEvaluationResolve(
  resolve: ResolvedConfig['environments'][string]['resolve'],
  root: string,
  disableTsconfigPaths: boolean,
  configuredEvaluationPackages: Set<string>
) {
  const noExternal = resolve.noExternal
  const noExternalFilter =
    noExternal && noExternal !== true
      ? createFilter(undefined, noExternal, { resolve: false })
      : undefined
  const isNoExternalPackage =
    noExternal === true
      ? () => true
      : noExternalFilter
        ? (packageName: string) => !noExternalFilter(packageName)
        : () => false

  return {
    ...resolve,
    external:
      resolve.external === true
        ? (true as const)
        : [
            ...new Set([
              ...(resolve.external || []).filter(
                (packageName) =>
                  !isConfiguredEvaluationPackage(
                    packageName,
                    configuredEvaluationPackages
                  )
              ),
              ...[
                ...scanInstalledThestralUIPackages(root, configuredEvaluationPackages)
                  .externalizable,
              ].filter((packageName) => !isNoExternalPackage(packageName)),
            ]),
          ],
    ...(disableTsconfigPaths && { tsconfigPaths: false }),
  }
}

function isConfiguredExternalPackage(
  source: string,
  external: string[] | true | undefined
) {
  if (external === true) return true
  const cleanSource = source.split(/[?#]/, 1)[0]
  return external?.some(
    (packageName) =>
      cleanSource === packageName || cleanSource.startsWith(`${packageName}/`)
  )
}

function createServeEvaluationConfig(
  config: ResolvedConfig,
  configuredEvaluationPackages: Set<string>
): ResolvedConfig {
  const environment = config.environments[THESTRALUI_EVALUATION_ENVIRONMENT]
  let packageResolver: ReturnType<typeof createIdResolver> | undefined
  const resolveBarePackage: EvaluationBarePackageResolver = async (
    evaluationEnvironment,
    source,
    importer
  ) => {
    const resolved = await packageResolver?.(evaluationEnvironment, source, importer)
    if (!resolved) return
    const cleanResolved = resolved.split(/[?#]/, 1)[0]
    if (
      !inlineEvaluationThestralUIPackage.test(source) &&
      !isConfiguredEvaluationPackage(source, configuredEvaluationPackages) &&
      isConfiguredExternalPackage(source, evaluationEnvironment.config.resolve.external)
    ) {
      return { id: source, external: true }
    }
    if (
      inlineEvaluationThestralUIPackage.test(source) ||
      isConfiguredEvaluationPackage(source, configuredEvaluationPackages) ||
      !normalizePath(cleanResolved).includes('/node_modules/') ||
      !externalizablePackageExtensions.has(path.extname(cleanResolved))
    ) {
      return resolved
    }
    return { id: source, external: true }
  }
  const plugins = environment.plugins.flatMap((plugin) => {
    if (isEvaluationCorePlugin(plugin)) {
      return [plugin]
    }
    if (isEvaluationUserPlugin(plugin)) {
      return [createEvaluationPluginFacade(plugin, resolveBarePackage)]
    }
    return []
  })
  if (environment.define?.['process.env.THESTRALUI_TARGET'] === '"native"') {
    plugins.unshift(
      createNativeEvaluationPlugin(config.root, environment.define['process.env.EXPO_OS'])
    )
  }
  const resolve = getEvaluationResolve(
    environment.resolve,
    config.root,
    plugins.some((plugin) => plugin.name === oneTsconfigPathsPluginName),
    configuredEvaluationPackages
  )

  const evaluationConfig: ResolvedConfig = {
    ...config,
    environments: {
      ...config.environments,
      [THESTRALUI_EVALUATION_ENVIRONMENT]: {
        ...environment,
        plugins,
        resolve,
      },
    },
  }
  packageResolver = createIdResolver(evaluationConfig)
  return evaluationConfig
}

async function createOwnedEvaluationConfig(
  config: ResolvedConfig,
  configuredEvaluationPackages: Set<string>
) {
  const environment = config.environments[THESTRALUI_EVALUATION_ENVIRONMENT]
  const plugins = environment.plugins
    .filter(isEvaluationUserPlugin)
    .map((plugin) => createEvaluationPluginFacade(plugin))
  if (environment.define?.['process.env.THESTRALUI_TARGET'] === '"native"') {
    plugins.unshift(
      createNativeEvaluationPlugin(config.root, environment.define['process.env.EXPO_OS'])
    )
  }
  const resolve = getEvaluationResolve(
    environment.resolve,
    config.root,
    plugins.some((plugin) => plugin.name === oneTsconfigPathsPluginName),
    configuredEvaluationPackages
  )
  const dev = { ...environment.dev }
  Reflect.deleteProperty(dev, 'createEnvironment')
  // vite fills `optimizeDeps.esbuildOptions` in itself while resolving, then
  // warns about the deprecated option when it sees it on the way back in. drop
  // it so re-resolving an already-resolved environment stays quiet; rolldown
  // reads `rolldownOptions`, which passes through untouched.
  const optimizeDeps = { ...environment.optimizeDeps }
  delete optimizeDeps.esbuildOptions

  // ModuleRunner needs Vite's serve-time core pipeline (especially import
  // analysis), but user plugin selection must remain the already-resolved
  // pipeline for the outer command. The facades retain only evaluation hooks,
  // so resolving this owned config cannot replay user configuration or outer
  // lifecycles.
  return resolveConfig(
    {
      configFile: false,
      root: config.root,
      mode: config.mode,
      logLevel: config.logLevel,
      plugins,
      define: environment.define,
      resolve,
      environments: {
        [THESTRALUI_EVALUATION_ENVIRONMENT]: {
          consumer: environment.consumer,
          keepProcessEnv: environment.keepProcessEnv,
          define: environment.define,
          resolve,
          optimizeDeps,
          dev: {
            ...dev,
            moduleRunnerTransform: true,
          },
        },
      },
    },
    'serve',
    config.mode
  )
}

// handle ESM/CJS duality for plugin dependencies - resolve from plugin's location, not user's project
const _pluginRequire = createRequire(
  typeof __filename === 'string' ? __filename : fileURLToPath(import.meta.url)
)
const resolve = (name: string) => _pluginRequire.resolve(name)
// require.resolve follows the CJS main; aliasing react-native to that bundles a
// second, untree-shakeable react-native-web next to the ESM one thestralui imports.
const resolveReactNativeWebEsm = () => {
  const packageJsonPath = resolve('react-native-web/package.json')
  const { module: esmEntry } = _pluginRequire(packageJsonPath) as { module: string }
  return path.join(path.dirname(packageJsonPath), esmEntry)
}
const normalizePath = (value: string) => value.replace(/\\/g, '/')

function createNativeEvaluationPlugin(
  root: string,
  nativePlatformLiteral?: string
): Plugin {
  const facadeId = '\0thestralui-native-evaluation'
  const modules = new Map([
    [facadeId, '@thestralui/web/react-native-compat/index'],
    [`${facadeId}:core`, 'thestralui/native'],
    [`${facadeId}:thestralui`, 'thestralui/native'],
  ])
  return {
    name: 'thestralui-native-evaluation',
    resolveId: {
      order: 'pre',
      handler(source) {
        // run before the app's web aliases, only in the compiler environment.
        if (source === 'react-native') return facadeId
        if (source === 'thestralui/styling') {
          return `${facadeId}:core`
        }
        if (source === 'thestralui') {
          return `${facadeId}:thestralui`
        }
      },
    },
    load(id) {
      const moduleName = modules.get(id)
      if (!moduleName) return
      const modulePath = resolve(moduleName)
      const colorPath = resolve('@thestralui/web/nativeColors')
      const nativePlatform = nativePlatformLiteral
        ? JSON.parse(nativePlatformLiteral)
        : undefined
      const names = Object.keys(
        Static.requireNativeEvaluationModule(modulePath, nativePlatform)
      ).filter((name) => name !== 'default' && name !== '__esModule')
      const colors =
        id === facadeId
          ? `, ...require(${JSON.stringify(colorPath)}).getNativeColorFactories(${nativePlatformLiteral || 'process.env.EXPO_OS || "ios"'})`
          : ''
      if (id === facadeId) names.push('PlatformColor', 'DynamicColorIOS')
      return `import { createRequire } from 'node:module'
const require = createRequire(${JSON.stringify(path.join(root, 'package.json'))})
const { requireNativeEvaluationModule } = require(${JSON.stringify(resolve('@thestralui/compiler'))})
const rn = { ...requireNativeEvaluationModule(${JSON.stringify(modulePath)}, ${nativePlatformLiteral || 'undefined'})${colors} }
export const { ${[...new Set(names)].join(', ')} } = rn
export default rn`
    },
  }
}

const PLUGIN_INSTANCE_KEY = '__thestralui_vite_plugin_instance__'

function reportCompilerStats(root: string, reports: Map<string, CompilerModuleReport>) {
  const report = createCompilerStatsReport(root, reports)
  console.info(
    formatCompilerStatsReport(report, process.env.THESTRALUI_COMPILER_STATS === 'verbose')
  )
  if (process.env.THESTRALUI_COMPILER_STATS_FILE) {
    const outputPath = path.resolve(root, process.env.THESTRALUI_COMPILER_STATS_FILE)
    writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`)
    console.info(
      `[thestralui] compiler stats JSON: ${path.relative(process.cwd(), outputPath)}`
    )
  }
}

function getNextPluginInstanceId() {
  const next = ((globalThis as any)[PLUGIN_INSTANCE_KEY] || 0) + 1
  ;(globalThis as any)[PLUGIN_INSTANCE_KEY] = next
  return next
}

// resolves package ids against the user's project root (not the plugin's
// install location). returns true if the id is resolvable, false if the
// dep isn't installed, safe to call for optional deps.
function isInstalled(projectRoot: string, id: string): boolean {
  try {
    const req = createRequire(path.join(projectRoot, 'package.json'))
    req.resolve(id)
    return true
  } catch {
    return false
  }
}

// Vite serves linked packages as source. Include component entries in the
// same optimized graph as setup so they share its live UI bindings. Follow the
// web export map, without pulling native integrations or optional peers in.
function linkedComponentEntries(root: string): string[] {
  if (!isInstalled(root, 'thestralui/package.json')) return []
  const req = createRequire(path.join(root, 'package.json'))
  const manifest = req.resolve('thestralui/package.json')
  if (normalizePath(manifest).includes('/node_modules/')) return []
  const { exports } = req(manifest)
  return Object.keys(exports ?? {})
    .filter((id) => {
      const target = exports[id]
      const browser = typeof target === 'string' ? target : target?.browser
      if (typeof browser !== 'string' || !/\.[cm]?js$/.test(browser)) return false
      const entry = path.resolve(path.dirname(manifest), browser)
      if (!existsSync(entry)) return false
      const source = readFileSync(entry, 'utf8')
      // The public wrapper also serves browser-only activation groups. Its
      // default assembly target owns the actual component imports.
      const origin = source.match(/from ['"](#assembly\/[^'"]+)['"]/)
      const implementation = origin
        ? readFileSync(createRequire(entry).resolve(origin[1]), 'utf8')
        : source
      return implementation.includes('@thestralui/ui/components/')
    })
    .map((id) => 'thestralui' + id.slice(1))
}

function addIfInstalled(
  userConf: { optimizeDeps?: { include?: string[] } },
  projectRoot: string | undefined,
  ids: string[]
): void {
  const root = projectRoot || process.cwd()
  userConf.optimizeDeps ||= {}
  userConf.optimizeDeps.include ||= []
  for (const id of ids) {
    if (!userConf.optimizeDeps.include.includes(id) && isInstalled(root, id)) {
      userConf.optimizeDeps.include.push(id)
    }
  }
}

type AliasOptions = {
  /** use @thestralui/web/react-native-compat/index, 'without-animated' for smaller bundle */
  rnwLite?: boolean | 'without-animated'
  /** alias both React Native SVG spellings to @thestralui/web/svg */
  svg?: boolean
}

type AliasEntry = { find: string | RegExp; replacement: string }

// A linked workspace dependency is served directly during development. Read
// the web export map because require.resolve would select its CommonJS build.
function webEntry(route: string) {
  const manifest = resolve('@thestralui/web/package.json')
  const routes = _pluginRequire(manifest).exports
  const target = routes[`./${route}`] ?? routes['./*']
  const esm = target.browser ?? target.import
  return normalizePath(
    path.resolve(
      path.dirname(manifest),
      (typeof esm === 'string' ? esm : esm.import).replace('*', route)
    )
  )
}

function resolveSvgWeb(source: string) {
  if (
    source === 'react-native-svg' ||
    source === '@thestralui/react-native-svg' ||
    source === '@thestralui/web/svg'
  ) {
    return webEntry('svg')
  }
}

// rolldown dependency prebundling uses this resolver rather than basePlugin.resolveId.
const svgOptimizerPlugin: Plugin = {
  name: 'thestralui-svg-optimizer',
  enforce: 'pre',
  resolveId: {
    filter: { id: /^(?:react-native-svg|@thestralui\/(?:react-native-svg|web\/svg))$/ },
    handler(source) {
      return resolveSvgWeb(source)
    },
  },
}

/**
 * returns vite-compatible aliases for thestralui
 * use this when you need control over alias ordering in your config
 */
export function thestraluiAliases(options: AliasOptions = {}): AliasEntry[] {
  const aliases: AliasEntry[] = []

  if (options.svg) {
    // both spellings, because a bare-specifier alias leaves the cjs entry
    // reachable and vite serves that file to the browser untransformed.
    const svg = webEntry('svg')
    aliases.push(
      { find: 'react-native-svg', replacement: svg },
      { find: '@thestralui/react-native-svg', replacement: svg }
    )
  }

  if (options.rnwLite) {
    const rnwl = webEntry(
      options.rnwLite === 'without-animated'
        ? 'react-native-compat/without-animated'
        : 'react-native-compat/index'
    )
    const base = path.dirname(rnwl)
    // Only redirect deep modules that the lightweight implementation supplies.
    // The rest must still resolve through the application's React Native Web.
    for (const directory of [base, path.join(base, '../rendering')]) {
      const modules = readdirSync(directory)
        .filter((file) => /^[\w]+\.mjs$/.test(file))
        .map((file) => file.slice(0, -4))
      if (!modules.length) continue
      aliases.push({
        find: new RegExp(
          `^react-native(?:-web)?/dist/(?:exports|modules)/(?:.*/)?(${modules.join('|')})$`
        ),
        replacement: `${normalizePath(directory)}/$1.mjs`,
      })
    }
    aliases.push(
      { find: /^react-native$/, replacement: rnwl },
      {
        find: /^react-native\/Libraries\/Utilities\/codegenNativeComponent$/,
        replacement: `${normalizePath(base)}/codegenNativeComponent.mjs`,
      },
      {
        find: /^react-native\/Libraries\/Utilities\/codegenNativeCommands?$/,
        replacement: `${normalizePath(base)}/codegenNativeCommands.mjs`,
      },
      {
        find: 'react-native/package.json',
        replacement: resolve('@thestralui/web/package.json'),
      },
      { find: /^react-native-web$/, replacement: rnwl }
    )
  }

  return aliases
}

type VxrnNativePluginContext = {
  root: string
  platform: 'ios' | 'android'
  dev: boolean
}

function createThestralUINativePlugin(
  thestraluiOptionsIn: ThestralUIOptions,
  nativeContext?: VxrnNativePluginContext
): Plugin {
  let compilerFrontend = new Static.CompilerFrontend()
  const projectDependencies = new Set<string>()
  let root = nativeContext?.root || process.cwd()
  let projectPromise: Promise<Static.CompilerProject | null> | null = null
  let nativeOptions: ThestralUIOptions | null = null
  let rebuildProject = false
  let generation = 0

  const loadProject = async (resolveModule: (specifier: string) => Promise<string>) => {
    if (projectPromise) return projectPromise
    const shouldRebuild = rebuildProject
    rebuildProject = false
    const pending = (async () => {
      projectDependencies.clear()
      const loadedOptions = await Static.loadThestralUIBuildConfigAsync(
        { ...thestraluiOptionsIn, root, platform: 'native', outputCSS: undefined },
        viteBuildConfigLoader
      )
      const options = {
        ...loadedOptions,
        root,
        nativePlatform: nativeContext?.platform || loadedOptions.nativePlatform,
        outputCSS: undefined,
      }
      nativeOptions = options
      for (const dependency of Static.getThestralUIBuildConfigDependencies(
        loadedOptions
      )) {
        projectDependencies.add(normalizePath(dependency))
      }
      if (options.disable || options.disableExtraction) return null
      const project = await Static.loadCompilerProject({
        root,
        target: 'native',
        options,
        rebuild: shouldRebuild,
        generation: `vite-native:${generation + 1}`,
        missingProjectMessage:
          'Unable to load the ThestralUI project for Vite native compilation',
        async resolveComponents(moduleNames) {
          return Promise.all(
            moduleNames.map(async (moduleName) => {
              const id = await resolveModule(moduleName)
              projectDependencies.add(normalizePath(id.split(/[?#]/, 1)[0]))
              return { moduleName, id }
            })
          )
        },
      })
      for (const dependency of project.projectInfo.dependencies ?? []) {
        projectDependencies.add(normalizePath(dependency.split(/[?#]/, 1)[0]))
      }
      const configPath = options.config || 'thestralui.config.ts'
      projectDependencies.add(
        normalizePath(
          path.isAbsolute(configPath) ? configPath : path.resolve(root, configPath)
        )
      )
      const buildFile = options.buildFile || 'thestralui.build.ts'
      projectDependencies.add(
        normalizePath(
          path.isAbsolute(buildFile) ? buildFile : path.resolve(root, buildFile)
        )
      )
      if (options.themeBuilder?.input) {
        projectDependencies.add(
          normalizePath(
            path.isAbsolute(options.themeBuilder.input)
              ? options.themeBuilder.input
              : path.resolve(root, options.themeBuilder.input)
          )
        )
      }
      generation++
      return project
    })()
    const guarded = pending.catch((error) => {
      if (projectPromise === guarded) projectPromise = null
      rebuildProject = true
      throw error
    })
    projectPromise = guarded
    return projectPromise
  }

  return {
    name: 'thestralui-native-compiler',
    enforce: 'post',
    configResolved(config) {
      root = config.root
    },
    watchChange(id) {
      if (projectDependencies.has(normalizePath(id.split(/[?#]/, 1)[0]))) {
        rebuildProject = true
        projectPromise = null
        compilerFrontend = new Static.CompilerFrontend()
      }
    },
    transform: {
      order: 'pre',
      async handler(code, id) {
        const environmentName = nativeContext?.platform || this.environment?.name
        if (environmentName !== 'ios' && environmentName !== 'android') return
        const [validId] = id.split('?')
        if (
          !validId ||
          !/\.[jt]sx$/.test(validId) ||
          normalizePath(validId).split('/').includes('node_modules')
        ) {
          return
        }
        const { shouldDisable } = await Static.getPragmaOptions({
          source: code,
          path: validId,
        })
        if (shouldDisable) return

        const resolve = async (specifier: string, importer: string) => {
          const resolution = await this.resolve(specifier, importer, { skipSelf: true })
          return resolution
            ? { id: resolution.id, external: resolution.external === true }
            : null
        }
        const project = await loadProject(async (specifier) => {
          const resolution = await resolve(
            specifier,
            path.join(root, '__thestralui_native.tsx')
          )
          if (!resolution) {
            throw new Error(`Unable to resolve native compiler component ${specifier}`)
          }
          return resolution.id
        })
        if (!project) return
        for (const dependency of projectDependencies) this.addWatchFile(dependency)

        const result = await compilerFrontend.compile({
          id: validId,
          source: code,
          root,
          target: 'native',
          project,
          resolve,
          evaluate: async ({ id: moduleId }) =>
            nativeOptions
              ? Static.evaluateComponentModule(nativeOptions, moduleId)
              : null,
          load: async (dependencyId) => {
            const cleanDependencyId = dependencyId.split(/[?#]/, 1)[0]
            if (!path.isAbsolute(cleanDependencyId)) return null
            try {
              return await readFile(cleanDependencyId, 'utf8')
            } catch {
              return null
            }
          },
        })
        for (const dependency of result.plan.dependencies) {
          if (path.isAbsolute(dependency)) this.addWatchFile(dependency)
        }
        if (result.plan.css) {
          throw new Error(
            `Native ThestralUI compilation produced unexpected CSS for ${validId}`
          )
        }
        return result.output.changed
          ? { code: result.output.code, map: result.output.map as any }
          : undefined
      },
    },
  }
}

export function thestraluiNativePlugin(
  thestraluiOptionsIn: ThestralUIOptions = {}
): Plugin {
  const plugin = createThestralUINativePlugin(thestraluiOptionsIn)
  const api =
    plugin.api && typeof plugin.api === 'object'
      ? (plugin.api as Record<string, unknown>)
      : {}

  return {
    ...plugin,
    api: {
      ...api,
      vxrnNative: (context: VxrnNativePluginContext) =>
        createThestralUINativePlugin(thestraluiOptionsIn, context),
    },
  }
}

export type ThestralUIVitePluginOptions = ThestralUIOptions & {
  disableResolveConfig?: boolean
}

export type ThestralUIInternalPluginOptions = ThestralUIVitePluginOptions & {
  /**
   * Wraps compiler-extracted ThestralUI CSS before it is served.
   * `@thestralui/vite-plugin/tailwind` uses it to put those rules in `@layer thestralui`, which is
   * what orders them against official Tailwind's `theme`/`utilities` layers.
   */
  wrapExtractedCSS?: (css: string) => string
  /**
   * Set by the zero-runtime controller when this invocation is an island child
   * build. The island keeps the full runtime and contributes its compiler atomic
   * CSS to the parent's single artifact instead of injecting its own.
   */
  zeroIslandBuild?: ZeroIslandBuildContext
}

/**
 * The base ThestralUI Vite plugins plus the one config loader they evaluate through.
 *
 * `@thestralui/vite-plugin/tailwind` wraps this: it reuses the returned loader for its own
 * scanner plugin, so the ThestralUI config is evaluated exactly once for both.
 */
export function createThestralUIPlugins({
  disableResolveConfig,
  wrapExtractedCSS = (css) => css,
  zeroIslandBuild,
  ...thestraluiOptionsIn
}: ThestralUIInternalPluginOptions = {}): {
  plugins: PluginOption[]
  loader: ViteThestralUILoader
} {
  // extraction ON by default, set disableExtraction: true to opt out
  let shouldExtract = !thestraluiOptionsIn.disableExtraction

  // temporary vxrn native env bridge
  const runtime: typeof globalThis & { __vxrnEnableNativeEnv?: boolean } = globalThis
  const enableNativeEnv = !!runtime.__vxrnEnableNativeEnv
  const thestraluiLoader = createViteThestralUILoader(thestraluiOptionsIn)
  const compilerFrontends = new WeakMap<Environment, Static.CompilerFrontend>()
  const getCompilerFrontend = (environment: Environment) => {
    let frontend = compilerFrontends.get(environment)
    if (!frontend) {
      frontend = new Static.CompilerFrontend()
      compilerFrontends.set(environment, frontend)
    }
    return frontend
  }
  const pluginInstanceId = getNextPluginInstanceId()
  const configuredEvaluationPackages = new Set<string>()
  let buildEnvironmentPromise: Promise<void> | null = null
  let buildCleanupPromise: Promise<void> | null = null
  const activeBuildEnvironments = new Set<Environment>()
  const compilerReports =
    process.env.THESTRALUI_COMPILER_STATS || process.env.THESTRALUI_COMPILER_STATS_FILE
      ? new Map<string, CompilerModuleReport>()
      : null

  const releaseBuildEnvironment = async (environment: Environment) => {
    if (!activeBuildEnvironments.delete(environment) || activeBuildEnvironments.size) {
      return
    }
    if (compilerReports?.size) {
      reportCompilerStats(config?.root ?? process.cwd(), compilerReports)
    }
    const currentCleanup = Promise.resolve().then(async () => {
      try {
        await thestraluiLoader.cleanup()
      } finally {
        buildEnvironmentPromise = null
      }
    })
    buildCleanupPromise = currentCleanup
    try {
      await currentCleanup
    } finally {
      if (buildCleanupPromise === currentCleanup) {
        buildCleanupPromise = null
      }
    }
  }

  const extensions = [
    `.web.mjs`,
    `.web.js`,
    `.web.jsx`,
    `.web.ts`,
    `.web.tsx`,
    '.mjs',
    '.js',
    '.mts',
    '.ts',
    '.jsx',
    '.tsx',
    '.json',
  ]

  const getEvaluationEnvironmentOptions = (
    resolvedRoot: string,
    userNoExternal: EvaluationNoExternal,
    platform: ThestralUIOptions['platform'],
    nativePlatform: ThestralUIOptions['nativePlatform']
  ): EnvironmentOptions => ({
    consumer: 'server',
    keepProcessEnv: true,
    define: {
      'process.env.IS_STATIC': JSON.stringify('is_static'),
      'process.env.THESTRALUI_IS_CLIENT': JSON.stringify(false),
      'process.env.THESTRALUI_IS_SERVER': JSON.stringify(true),
      'process.env.THESTRALUI_TARGET': JSON.stringify(platform || 'web'),
      ...(nativePlatform && { 'process.env.EXPO_OS': JSON.stringify(nativePlatform) }),
      'process.env.THESTRALUI_ENVIRONMENT': JSON.stringify(
        THESTRALUI_EVALUATION_ENVIRONMENT
      ),
      // Config evaluation must retain createThestralUI and CSS generation even when
      // the client graph is zero or the client claims the artifact. Inheriting
      // either literal from the outer build empties the artifact it generates.
      'process.env.THESTRALUI_RUNTIME': JSON.stringify('full'),
      'process.env.THESTRALUI_DID_OUTPUT_CSS': JSON.stringify(''),
      // Client configs may strip theme values. Compiler evaluation and outputCSS
      // must use the full config regardless of which outer Vite environment runs last.
      'process.env.VITE_ENVIRONMENT': JSON.stringify('ssr'),
      'process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL': JSON.stringify('1'),
    },
    resolve: {
      // `thestralui-compiler` first, so a package we control can publish a build
      // with no app runtime in it and have the compiler pick that instead. The
      // reanimated driver uses it: the real one imports react-native-reanimated
      // at module scope, which node cannot load (extensionless and directory
      // relative imports), so evaluating any config registering that driver used
      // to fail outright. A condition is the portable way to express this, since
      // every bundler integration can add the same one and an app configures
      // nothing.
      conditions: [
        THESTRALUI_COMPILER_CONDITION,
        ...(platform === 'native' ? ['react-native'] : []),
        ...defaultClientConditions,
      ],
      mainFields: [...defaultClientMainFields],
      noExternal: mergeEvaluationNoExternal(
        [
          inlineEvaluationThestralUIPackage,
          ...configuredEvaluationPackages,
          // a condition only holds while Vite resolves, so these must not reach node
          ...scanInstalledThestralUIPackages(resolvedRoot, configuredEvaluationPackages)
            .compilerCondition,
        ],
        userNoExternal
      ),
      extensions:
        platform === 'native'
          ? ['.native.ts', '.native.tsx', '.native.js', ...extensions]
          : extensions,
    },
    dev: {
      createEnvironment(name, resolved) {
        const evaluationConfig = createServeEvaluationConfig(
          resolved,
          configuredEvaluationPackages
        )
        // configuration updates are serialized by the shared loader. the runner
        // must not also re-import its entries on Vite's full-reload event.
        const environment = createRunnableDevEnvironment(name, evaluationConfig, {
          hot: false,
        })
        thestraluiLoader.setEnvironment(environment)
        return environment
      },
      moduleRunnerTransform: true,
    },
  })

  // start loading immediately but don't block. the rejection is swallowed here
  // only so node does not call it unhandled: the loader drops a failed promise,
  // so the first real caller re-runs the load and reports the error itself.
  void thestraluiLoader.loadThestralUIBuildConfig().catch(() => {})

  // helper to await load when needed
  const ensureLoaded = async () => {
    const promise = thestraluiLoader.getLoadPromise()
    if (promise) await promise
    const options = thestraluiLoader.getThestralUIOptions()
    // update shouldExtract from loaded config (thestralui.build.ts)
    if (options) {
      shouldExtract = !options.disableExtraction
    }
    return options
  }

  // extract plugin state
  const getHash = (input: string) => createHash('sha1').update(input).digest('base64')

  const cssMap = new Map<string, string>()
  const transformedModuleIds = new Set<string>()
  const compilerHotUpdateSignatures = new Map<string, string>()
  const compilerHotReloadSignatures = new Map<string, string>()
  // what has already been handed to `server.watcher.add`. chokidar's fsevents
  // backend has no dedupe: every add() of a path builds a fresh listener
  // closure and drops it in one Set per watch root, and nothing ever removes
  // it. re-adding the config's dependencies on each hot update therefore grows
  // that Set forever, and since the root consolidates to the whole project,
  // every filesystem event under it runs the entire Set. measured on a real app
  // after three hours: ~300 dependency files had become 45,228 listeners, each
  // doing a string concat and an indexOf per event, which pinned one core.
  let watchedDependencies = new Set<string>()
  let config: ResolvedConfig
  let server: ViteDevServer
  let zero: ZeroRuntimeController | null = null
  let zeroReceipt: ZeroGraphReceipt | null = null
  // closeBundle runs even when the build already failed, so a check there would
  // replace the real error with a derived one
  let zeroBuildFailed = false
  // The compiled-global-CSS tier: an ordinary compiled build that also owns an
  // `outputCSS` artifact and therefore derives THESTRALUI_DID_OUTPUT_CSS from it.
  let globalCSS: Static.GlobalCSSOwnership | null = null
  let globalCSSExpected: string | null = null
  // How many HTML entries received the zero artifact's stylesheet link. A zero
  // build with no HTML entry strips the rules and loads nothing.
  let zeroHtmlEntries = 0
  let zeroDevIslands: Promise<{ file: string }[]> = Promise.resolve([])
  const virtualExt = `.thestralui.css`

  const getAbsoluteVirtualFileId = (filePath: string) => {
    if (filePath.startsWith(config.root)) {
      return filePath
    }
    return normalizePath(path.join(config.root, filePath))
  }

  const isAppJSXSource = (filePath: string) => {
    if (!/\.[jt]sx$/.test(filePath)) return false
    const relative = path.relative(config.root, filePath)
    return (
      relative !== '' &&
      relative !== '..' &&
      !relative.startsWith(`..${path.sep}`) &&
      !relative.split(path.sep).includes('node_modules')
    )
  }

  const isFrameworkAnalysisRequest = (id: string) =>
    id.includes('__react-router-build-client-route')

  function isNotClient(environment?: Environment) {
    return environment?.name && environment.name !== 'client'
  }

  const isDevEnvironment = (environment: Environment): environment is DevEnvironment =>
    environment.mode === 'dev'

  function isNative(environment?: Environment) {
    return (
      environment?.name && (environment.name === 'ios' || environment.name === 'android')
    )
  }

  function invalidateCompilerModules() {
    if (server) {
      const ids = new Set([...transformedModuleIds, ...cssMap.keys()])
      for (const environment of Object.values(server.environments)) {
        if (environment.name === THESTRALUI_EVALUATION_ENVIRONMENT) continue
        for (const id of ids) {
          const modules = environment.moduleGraph.getModulesByFile(id)
          if (!modules) continue
          for (const module of modules) {
            environment.moduleGraph.invalidateModule(module)
          }
        }
      }
    }
    cssMap.clear()
  }

  const excludedId = '\0thestralui-excluded'
  function loadExcluded(id: string) {
    if (id === excludedId) return Static.excludedModuleSource('esm')
  }
  const basePlugin: Plugin = {
    name: 'thestralui',
    enforce: 'pre',

    load: loadExcluded,
    resolveId(source) {
      if (source === excludedId) return excludedId
      if (
        disableResolveConfig ||
        thestraluiOptionsIn.platform === 'native' ||
        isNative(this.environment)
      ) {
        return
      }
      // a framework can enable native environments alongside client and ssr.
      // web svg resolution must still use the DOM entry in those environments.
      return resolveSvgWeb(source)
    },

    configureServer(_server) {
      server = _server
      // a new server owns a new watcher, so what the last one knew about is gone
      watchedDependencies = new Set()
    },

    async closeServer({ reason }) {
      // Watch updates can still be writing config artifacts after Vite closes
      // its watcher. On restart the replacement server already owns the loader.
      if (reason === 'close') await thestraluiLoader.cleanup()
    },

    async buildEnd() {
      await releaseBuildEnvironment(this.environment)
    },

    async config(userConfig, env) {
      const options = await ensureLoaded()

      if (!options) {
        throw new Error(`No thestralui options loaded`)
      }
      const useReactNativeWebLite =
        thestraluiOptionsIn.useReactNativeWebLite ?? options.useReactNativeWebLite

      for (const source of [options.config, ...(options.components || [])]) {
        const packageName = getEvaluationPackageName(source)
        if (packageName) {
          configuredEvaluationPackages.add(packageName)
        }
      }

      const resolvedRoot = userConfig.root ? path.resolve(userConfig.root) : process.cwd()

      // An island child build is the full-runtime half of the same project, so it
      // never re-enters zero mode even though it reads the same thestralui.build.ts.
      zero = zeroIslandBuild
        ? null
        : await createZeroRuntimeController(options, resolvedRoot, userConfig.base || '/')

      // The island child build's artifact is the parent's, and a dev server has
      // no final graph to prove the relationship against, so both keep runtime
      // CSS generation. Production is where the claim is made and gated.
      globalCSS =
        zeroIslandBuild || env.command !== 'build'
          ? null
          : Static.resolveGlobalCSSOwnership(options, resolvedRoot)

      return {
        envPrefix: ['THESTRALUI_'],

        environments: {
          client: {
            define: {
              'process.env.THESTRALUI_IS_CLIENT': JSON.stringify(true),
              'process.env.THESTRALUI_ENVIRONMENT': '"client"',
              // Let the browser bundler fold the native-test platform checks.
              'process.env.TEST_NATIVE_PLATFORM':
                userConfig.environments?.client?.define?.[
                  'process.env.TEST_NATIVE_PLATFORM'
                ] ??
                userConfig.define?.['process.env.TEST_NATIVE_PLATFORM'] ??
                JSON.stringify(process.env.TEST_NATIVE_PLATFORM ?? ''),
              // An enforced zero client and its SSR peer both receive 'zero', so
              // SSR never imports a runtime hydration removed.
              ...(zero?.isEnforcing && {
                'process.env.THESTRALUI_RUNTIME': JSON.stringify('zero'),
              }),
              // Derived, never author-set. generateBundle proves the artifact
              // exists, matches this build's config, and is in the client graph;
              // a build that cannot prove it fails instead of shipping.
              ...(globalCSS && {
                'process.env.THESTRALUI_DID_OUTPUT_CSS': JSON.stringify('1'),
              }),
            },
          },
          ssr: {
            define: {
              // the server and client must make the same class-versus-inline
              // decision or the first client render cannot hydrate the server HTML.
              ...(globalCSS && {
                'process.env.THESTRALUI_DID_OUTPUT_CSS': JSON.stringify('1'),
              }),
            },
          },
          [THESTRALUI_EVALUATION_ENVIRONMENT]: getEvaluationEnvironmentOptions(
            resolvedRoot,
            userConfig.environments?.[THESTRALUI_EVALUATION_ENVIRONMENT]?.resolve
              ?.noExternal,
            options.platform,
            options.nativePlatform
          ),
        },

        define: {
          // Config evaluation, report builds, and native builds keep ordinary
          // ThestralUI runtime behavior. An island child build keeps the component
          // runtime but its rules live in the parent's artifact. Vite merges this
          // hook's result over the child build's own config, so the literal is
          // owned here.
          'process.env.THESTRALUI_RUNTIME': JSON.stringify(
            zeroIslandBuild ? 'island' : 'full'
          ),
          // reanimated support
          _frameTimestamp: undefined,
          _WORKLET: false,
          __DEV__: `${env.mode === 'development'}`,
          'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || env.mode),
          'process.env.ENABLE_RSC': JSON.stringify(process.env.ENABLE_RSC || ''),
          'process.env.ENABLE_STEPS': JSON.stringify(process.env.ENABLE_STEPS || ''),
          'process.env.IS_STATIC': JSON.stringify(false),
          ...(env.mode === 'production' && {
            'process.env.THESTRALUI_OPTIMIZE_THEMES': JSON.stringify(true),
          }),
        },
        resolve:
          disableResolveConfig || enableNativeEnv
            ? {}
            : {
                extensions,
                alias: {
                  ...(options.platform !== 'native' && {
                    'react-native/Libraries/Renderer/shims/ReactFabric': excludedId,
                    'react-native/Libraries/Utilities/codegenNativeComponent': excludedId,
                    ...(!useReactNativeWebLite && {
                      'react-native': resolveReactNativeWebEsm(),
                    }),
                  }),
                },
              },
      }
    },
  }

  const rnwLitePlugin: Plugin = {
    name: 'thestralui-rnw-lite',
    // framework plugins add their default react-native-web aliases from a
    // normal config hook, so apply the explicit lite choice after them.
    enforce: 'post',

    config() {
      if (enableNativeEnv) {
        return {}
      }

      const options = thestraluiLoader.getThestralUIOptions()
      const useReactNativeWebLite =
        thestraluiOptionsIn.useReactNativeWebLite ?? options?.useReactNativeWebLite
      if (!useReactNativeWebLite) {
        return {}
      }

      // the dep scanner does not follow transitive packages through the
      // react-native to rnw-lite alias. pre-include the CJS dependencies that
      // would otherwise reach the browser raw or trigger a mid-load optimize.
      const include: string[] = []
      for (const dependency of ['memoize-one', '@react-native/normalize-color']) {
        if (isInstalled(process.cwd(), dependency)) include.push(dependency)
      }

      return {
        resolve: {
          alias: thestraluiAliases({ rnwLite: useReactNativeWebLite }),
        },
        ssr: {
          // Installed packages are externalized by default in SSR builds, which
          // bypasses the RNW-lite alias and executes React Native Web's CJS entry
          // directly in Node. Bundle the ThestralUI/RN boundary just as Vite does
          // for linked workspace packages.
          noExternal: [
            /^@thestralui\//,
            'thestralui',
            'react-native',
            'react-native-web',
          ],
        },
        optimizeDeps: {
          // Dependency optimization runs its own bundler. Resolve the same virtual
          // module there before it attempts to read the alias from disk.
          rolldownOptions: {
            plugins: [{ name: 'thestralui-excluded', load: loadExcluded }],
          },
          // upstream react-native-web must not be pre-bundled when aliased to lite
          exclude: ['react-native-web'],
          include,
        },
      }
    },
  }

  // extract plugin for optimize mode
  // always included, but checks shouldExtract dynamically after config loads
  const extractPlugin: Plugin = {
    name: 'thestralui-extract',
    enforce: 'pre',

    async config(userConf) {
      // wait for config to load to know if we should extract
      await ensureLoaded()

      userConf.optimizeDeps ||= {}
      userConf.optimizeDeps.include ||= []

      if (!disableResolveConfig && thestraluiOptionsIn.platform !== 'native') {
        userConf.optimizeDeps.rolldownOptions ||= {}
        const existingPlugins = userConf.optimizeDeps.rolldownOptions.plugins
        userConf.optimizeDeps.rolldownOptions.plugins = [
          svgOptimizerPlugin,
          ...(Array.isArray(existingPlugins)
            ? existingPlugins
            : existingPlugins
              ? [existingPlugins]
              : []),
        ]
      }

      // These dependencies are CJS and break when served directly to the browser
      // (`exports`/`module` is not defined). Pre-bundle them before ThestralUI's linked
      // package graph can expose them as late-discovered transitive dependencies.
      userConf.optimizeDeps.include.push('inline-style-prefixer')
      addIfInstalled(userConf, userConf.root, ['@react-native/normalize-color'])

      // Keep context providers and their consumers in a single optimized graph.
      const shared = [
        'thestralui',
        ...linkedComponentEntries(userConf.root || process.cwd()),
        'thestralui/styling',
        'thestralui/compiled',
        'thestralui/animations/css',
        '@thestralui/web/animated-number',
        'thestralui/toast',
        'thestralui/sheet',
      ]
      addIfInstalled(userConf, userConf.root, shared)

      userConf.resolve ||= {}
      userConf.resolve.dedupe ||= []
      for (const id of shared) {
        if (
          !userConf.resolve.dedupe.includes(id) &&
          isInstalled(userConf.root || process.cwd(), id)
        ) {
          userConf.resolve.dedupe.push(id)
        }
      }
    },

    async configResolved(resolvedConfig) {
      config = resolvedConfig
    },

    async buildStart() {
      const buildConfig = this.environment.getTopLevelConfig()
      if (buildConfig.command !== 'build') {
        if (this.environment.name === 'client') {
          const dependencies = await thestraluiLoader.ensureFullConfigLoaded()
          for (const dependency of dependencies) this.addWatchFile(dependency)
        }
        return
      }

      const pendingCleanup = buildCleanupPromise
      if (pendingCleanup) {
        await pendingCleanup
      }

      const buildEnvironment = this.environment
      activeBuildEnvironments.add(buildEnvironment)
      try {
        if (!thestraluiLoader.getEnvironment()) {
          await thestraluiLoader.loadThestralUIBuildConfig()
          buildEnvironmentPromise ||= (async () => {
            const evaluationConfig = await createOwnedEvaluationConfig(
              buildConfig,
              configuredEvaluationPackages
            )
            const evaluationEnvironment = createRunnableDevEnvironment(
              THESTRALUI_EVALUATION_ENVIRONMENT,
              evaluationConfig,
              { hot: false }
            )
            try {
              await evaluationEnvironment.init()
            } catch (error) {
              await evaluationEnvironment.close().catch(() => undefined)
              throw error
            }
            thestraluiLoader.setEnvironment(evaluationEnvironment, { owned: true })
          })()
          await buildEnvironmentPromise
        }
      } catch (error) {
        await releaseBuildEnvironment(buildEnvironment)
        throw error
      }
    },

    hotUpdate: {
      order: 'post',
      async handler(options) {
        if (!thestraluiLoader.isEvaluationDependency(options.file)) {
          if (this.environment.name !== 'client') return
          const compilerFrontend = getCompilerFrontend(this.environment)
          // the file can vanish between the watcher event and this read (a temp
          // directory a test wrote and removed): that is the delete it looks
          // like, not a failure worth vite's error overlay in every open tab
          let source: string | null = null
          if (options.type !== 'delete') {
            try {
              source = await options.read()
            } catch (error) {
              if (
                !(error instanceof Error && 'code' in error && error.code === 'ENOENT')
              ) {
                throw error
              }
            }
          }
          const affectedModules = new Set<EnvironmentModuleNode>()
          const compilerHmrRoots = new Set<string>(
            compilerFrontend.dependentsOf(options.file)
          )
          if (compilerHmrRoots.size || compilerFrontend.has(options.file)) {
            compilerHmrRoots.add(options.file)
          }
          if (compilerFrontend.has(options.file) || compilerHmrRoots.size > 0) {
            const loadedOptions = await ensureLoaded()
            if (!loadedOptions?.disable) {
              const invalidatedIds =
                source === null
                  ? (await compilerFrontend.remove(options.file)).invalidatedIds
                  : await compilerFrontend.update({
                      id: options.file,
                      source,
                      root: config.root,
                      target: 'web',
                      environment: this.environment.name,
                      project: {
                        ...(await thestraluiLoader.getCompilerProject()),
                        generation: `${pluginInstanceId}:${thestraluiLoader.getGeneration()}`,
                      },
                      resolve: async (specifier, importer) => {
                        const resolution =
                          await this.environment.pluginContainer.resolveId(
                            specifier,
                            importer
                          )
                        return resolution
                          ? { id: resolution.id, external: resolution.external === true }
                          : null
                      },
                      load: async (dependencyId) => {
                        const cleanDependencyId = dependencyId.split(/[?#]/, 1)[0]
                        if (!path.isAbsolute(cleanDependencyId)) return null
                        try {
                          return await readFile(cleanDependencyId, 'utf8')
                        } catch {
                          return null
                        }
                      },
                    })
              for (const invalidatedId of invalidatedIds) {
                for (const module of this.environment.moduleGraph.getModulesByFile(
                  invalidatedId
                ) ?? []) {
                  this.environment.moduleGraph.invalidateModule(module)
                  if (compilerHmrRoots.has(invalidatedId) || module.isSelfAccepting) {
                    affectedModules.add(module)
                  }
                }
                const cssId = getAbsoluteVirtualFileId(`${invalidatedId}${virtualExt}`)
                const cssModule = this.environment.moduleGraph.getModuleById(cssId)
                if (cssModule) {
                  // returned alongside its importer so vite sends a css-update with a
                  // fresh timestamp; an invalidation alone leaves the browser on the
                  // cached stylesheet while the new class hashes have no rules
                  this.environment.moduleGraph.invalidateModule(cssModule)
                  affectedModules.add(cssModule)
                }
              }
            }
          }
          return affectedModules.size ? [...affectedModules] : undefined
        }

        const signature = await (async () => {
          if (options.type === 'delete') {
            return getHash(`${options.type}:${options.file}`)
          }
          try {
            return getHash(`${options.type}:${options.file}:${await options.read()}`)
          } catch {
            return getHash(`${options.type}:${options.file}:${options.timestamp}`)
          }
        })()

        if (compilerHotUpdateSignatures.get(options.file) !== signature) {
          compilerHotUpdateSignatures.set(options.file, signature)
          thestraluiLoader.invalidate(options.file)
          invalidateCompilerModules()
        }
        const dependencies = await thestraluiLoader.ensureFullConfigLoaded()
        const unwatched = dependencies.filter((file) => !watchedDependencies.has(file))
        if (unwatched.length) {
          for (const file of unwatched) watchedDependencies.add(file)
          server.watcher.add(unwatched)
        }
        if (
          this.environment.name === 'client' &&
          compilerHotReloadSignatures.get(options.file) !== signature
        ) {
          compilerHotReloadSignatures.set(options.file, signature)
          this.environment.hot.send({
            type: 'full-reload',
            path: '*',
            triggeredBy: options.file,
          })
        }
        return []
      },
    },

    async watchChange(id) {
      if (config.command !== 'build') {
        return
      }
      if (thestraluiLoader.isEvaluationDependency(id)) {
        thestraluiLoader.invalidate(id)
        invalidateCompilerModules()
      }
    },

    async resolveId(source) {
      if (isNative(this.environment)) {
        return
      }

      if (isNotClient(this.environment)) {
        return
      }

      if (!shouldExtract) return

      const [validId, query] = source.split('?')

      if (!validId.endsWith(virtualExt)) {
        return
      }

      const absoluteId = validId.startsWith(config.root)
        ? validId
        : getAbsoluteVirtualFileId(validId)

      if (cssMap.has(absoluteId)) {
        return absoluteId + (query ? `?${query}` : '')
      }
    },

    async load(id) {
      const options = thestraluiLoader.getThestralUIOptions()
      if (options?.disable) {
        return
      }

      if (isNative(this.environment)) {
        return
      }

      if (isNotClient(this.environment)) {
        return
      }

      if (!shouldExtract) return

      const [validId] = id.split('?')
      if (!validId.endsWith(virtualExt)) return
      // the importer's transform is what fills this module's css. after a hot
      // update the browser can fetch the css-update before it re-imports the
      // component, so run (or join) that transform here instead of serving the
      // rules of the previous edit
      if (isDevEnvironment(this.environment)) {
        const importer = this.environment.moduleGraph.getModuleById(
          validId.slice(0, -virtualExt.length)
        )
        if (importer && importer.transformResult == null) {
          await this.environment.transformRequest(importer.url)
        }
      }
      return cssMap.get(validId)
    },
  }

  // Source and compiled JSX reach this filtered post-transform after user syntax
  // plugins and before Vite import analysis.
  const sharedCompilerPlugin: Plugin = {
    name: 'thestralui-compiler',
    enforce: 'post',
    transform: {
      order: 'pre',
      async handler(code, id) {
        if (this.environment?.name === THESTRALUI_EVALUATION_ENVIRONMENT) return
        if (!thestraluiLoader.getEnvironment()) return
        if (isNative(this.environment)) return

        const [validId] = id.split('?')
        if (
          isFrameworkAnalysisRequest(id) ||
          !isAppJSXSource(validId) ||
          !/\.[jt]sx$/.test(validId)
        )
          return
        const options = await ensureLoaded()
        if (options?.disable || !shouldExtract) return

        const { shouldDisable } = await Static.getPragmaOptions({
          source: code,
          path: validId,
        })
        if (shouldDisable) return

        const evaluationDependencies = await thestraluiLoader.ensureFullConfigLoaded()
        for (const dependency of evaluationDependencies) this.addWatchFile(dependency)
        const compilerProject = await thestraluiLoader.getCompilerProject()
        const compilerFrontend = getCompilerFrontend(this.environment)
        const result = await compilerFrontend.compile({
          id: validId,
          source: code,
          root: config.root,
          target: 'web',
          environment: this.environment.name,
          project: {
            ...compilerProject,
            generation: `${pluginInstanceId}:${thestraluiLoader.getGeneration()}`,
            // `report` runs the same analysis as `enforce`, including the
            // mode-aware diagnostics, so both emit the identical violation list
            zeroRuntime: zero !== null,
          },
          resolve: async (specifier, importer) => {
            const resolution = await this.resolve(specifier, importer, { skipSelf: true })
            return resolution
              ? { id: resolution.id, external: resolution.external === true }
              : null
          },
          evaluate: ({ id: moduleId }) => thestraluiLoader.evaluateModule(moduleId),
          load: async (dependencyId) => {
            const cleanDependencyId = dependencyId.split(/[?#]/, 1)[0]
            if (!path.isAbsolute(cleanDependencyId)) return null
            try {
              return await readFile(cleanDependencyId, 'utf8')
            } catch {
              return null
            }
          },
        })
        transformedModuleIds.add(validId)
        compilerReports?.set(validId, {
          stats: result.plan.stats,
          diagnostics: result.plan.diagnostics,
        })
        for (const dependency of result.plan.dependencies) {
          if (path.isAbsolute(dependency)) this.addWatchFile(dependency)
        }

        // Island child build: the parent owns the one CSS artifact, so route this
        // module's atomic rules there and inject nothing.
        if (zeroIslandBuild) {
          zeroIslandBuild.artifact.setIslandModuleCSS(
            zeroIslandBuild.islandId,
            validId,
            wrapExtractedCSS(result.plan.css)
          )
          return result.output.changed
            ? { code: result.output.code, map: result.output.map as any }
            : undefined
        }

        if (zero) {
          const zeroResult = Static.transformZeroModule({
            mode: zero.isEnforcing ? 'enforce' : 'report',
            id: validId,
            root: config.root,
            source: code,
            plan: result.plan,
            config: (await thestraluiLoader.getThestralUIConfig())!,
            isThestralUISpecifier: Static.isThestralUISpecifier,
            resolveIslandLoader: (specifier) => {
              const islandId = zero!.loaderIds.get(
                zeroModuleKey(path.resolve(path.dirname(validId), specifier))
              )
              return islandId ? { islandId } : null
            },
            resolveIslandModule: (specifier) =>
              zero!.islandModuleIds.get(
                zeroModuleKey(path.resolve(path.dirname(validId), specifier))
              ) ?? null,
          })
          zero.transformed.add(validId)
          if (zeroResult.erased.exports.length) {
            zero.erasedExports.set(validId, zeroResult.erased.exports)
          }
          for (const violation of zeroResult.violations) {
            const { line, column } = Static.offsetToLineColumn(code, violation.span.start)
            zero.violations.push({
              file: path.relative(config.root, validId),
              line,
              column,
              rule: violation.rule,
              code: violation.code,
              component: violation.component,
              message: violation.message,
            })
          }
          // `report` runs the same analysis and then leaves everything else
          // alone: full runtime, ordinary CSS handling, unchanged source. So it
          // falls through to the ordinary path below.
          if (zero.isEnforcing) {
            Static.mergeIslandBridges(zero.bridges, zeroResult.bridges)
            const moduleCSS = [
              wrapExtractedCSS(result.plan.css),
              ...zeroResult.bridgeCSS.values(),
            ]
              .filter(Boolean)
              .join('\n')

            // Production combines every module's rules into the one artifact the
            // entry loads. Development keeps them on Vite's per-module CSS
            // modules, where the importer owns the ordering and hot replacement
            // already works.
            if (config.command !== 'build') {
              let cssImport = ''
              if (moduleCSS) {
                const rootRelativeId = `${validId}${virtualExt}`
                cssMap.set(getAbsoluteVirtualFileId(rootRelativeId), moduleCSS)
                this.addWatchFile(rootRelativeId)
                cssImport = `\nimport "${rootRelativeId}";`
              }
              return {
                code: `${zeroResult.output.code}${cssImport}`,
                map: zeroResult.output.map as any,
              }
            }

            for (const [identifier, rules] of zeroResult.bridgeCSS) {
              zero.artifact.setBridgeRules(identifier, rules)
            }
            zero.artifact.setZeroModuleCSS(validId, wrapExtractedCSS(result.plan.css))
            return zeroResult.output.changed
              ? { code: zeroResult.output.code, map: zeroResult.output.map as any }
              : undefined
          }
        }

        const isSSR = isNotClient(this.environment)
        let cssImport: string | null = null
        if (result.plan.css) {
          const rootRelativeId = `${validId}${virtualExt}`
          const absoluteId = getAbsoluteVirtualFileId(rootRelativeId)
          cssMap.set(absoluteId, wrapExtractedCSS(result.plan.css))
          this.addWatchFile(rootRelativeId)
          if (!isSSR) cssImport = `import "${rootRelativeId}";`
        }
        const finalCode = cssImport
          ? `${result.output.code}\n${cssImport}`
          : result.output.code
        return result.output.changed || cssImport
          ? { code: finalCode, map: result.output.map as any }
          : undefined
      },
    },
  }

  // Owns the single CSS artifact, the island child builds, and the module-graph
  // gate that is the only thing that actually proves the zero guarantee.
  //
  // Development runs the same lowering and reference erasure, so the runtime
  // that generates design-system, :root, font and theme CSS is gone there too.
  // The dev server therefore has to serve that CSS itself: it publishes the
  // config half at the same href production uses and builds the islands once at
  // startup. Per-module atomic rules keep Vite's own `.thestralui.css` modules in
  // dev, which is where hot replacement already works; production combines them
  // into the one artifact instead.
  const zeroRuntimePlugin: Plugin = {
    name: 'thestralui-zero-runtime',
    enforce: 'post',

    async buildStart() {
      if (!zero || this.environment.name !== 'client') return
      await thestraluiLoader.ensureFullConfigLoaded()
      const thestraluiConfig = await thestraluiLoader.getThestralUIConfig()
      if (!thestraluiConfig) {
        throw new Error(
          `[thestralui zero-runtime] the ThestralUI config did not evaluate, so no CSS artifact can be generated`
        )
      }
      zero.violations.length = 0
      zero.transformed.clear()
      zero.erasedExports.clear()
      if (!zero.isEnforcing) return
      Static.assertZeroConfigDrivers(thestraluiConfig)
      zero.artifact.clearGraphs()
      zero.bridges.clear()
      zeroHtmlEntries = 0
      zero.artifact.setConfigCSS(thestraluiConfig.getCSS())

      // Production builds the islands at the end, once the zero graph is known.
      // Development has no such end, so they are built here, after the reset
      // that would otherwise discard their rules, and the dev server's artifact
      // route waits on this.
      if (config.command !== 'build') {
        const islands = zero
        zeroDevIslands = Promise.all(
          islands.resolved.islands.map((island) =>
            buildIsland({
              createPlugins: createThestralUIPlugins,
              island,
              controller: islands,
              root: config.root,
              outDir: zeroDevIslandDir(islands),
              mode: 'development',
            })
          )
        )
        await zeroDevIslands
      }
    },

    async configureServer(devServer) {
      if (!zero?.isEnforcing) return
      const islandBase = `${zero.cssHref.replace(ZERO_CSS_FILENAME, '')}${ZERO_ISLAND_DIRNAME}/`
      devServer.middlewares.use(async (request, response, next) => {
        const url = (request.url || '').split('?')[0]
        if (url !== zero!.cssHref && !url.startsWith(islandBase)) return next()
        // buildStart owns the artifact's contents and the island builds, so a
        // request that arrives first waits for it rather than reading a
        // half-populated artifact
        const bundles = await zeroDevIslands
        if (url === zero!.cssHref) {
          response.setHeader('content-type', 'text/css; charset=utf-8')
          response.setHeader('cache-control', 'no-cache')
          response.end(zero!.artifact.css())
          return
        }
        const file = findDevIslandFile(bundles, url.slice(islandBase.length))
        if (!file || !existsSync(file)) return next()
        response.setHeader('content-type', 'text/javascript; charset=utf-8')
        response.setHeader('cache-control', 'no-cache')
        response.end(readFileSync(file))
      })
    },

    // The last hook that still sees the resolved graph and runs before rolldown
    // renders chunks. An erased export that some module still imports has to be
    // reported here: by render time the bundler has already failed on it with a
    // message about a missing export, which says nothing about why it is missing.
    buildEnd(error) {
      if (!zero || this.environment.name !== 'client') return
      if (error) {
        zeroBuildFailed = true
        return
      }
      if (!zero.isEnforcing) return
      const importers = new Map<string, readonly string[]>()
      for (const moduleId of this.getModuleIds()) {
        importers.set(moduleId, this.getModuleInfo(moduleId)?.importers ?? [])
      }
      const escape = Static.erasedExportEscape({
        integration: 'vite',
        transformed: zero.transformed,
        erasedExports: zero.erasedExports,
        importersOf: importers,
      })
      if (escape) {
        zeroBuildFailed = true
        throw new Error(escape)
      }
    },

    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (!zero?.isEnforcing) return
        zeroHtmlEntries++
        return {
          html,
          tags: [
            {
              tag: 'link',
              attrs: { rel: 'stylesheet', href: zero.cssHref },
              injectTo: 'head',
            },
          ],
        }
      },
    },

    generateBundle(_outputOptions, bundle) {
      if (!zero?.isEnforcing || this.environment.name !== 'client') return
      // rolldown reports the modules that contributed rendered code per chunk,
      // which is exactly what shipped. Importer edges come from the whole
      // resolved graph so a forbidden module can name its shortest chain.
      const importers = new Map<string, string[]>()
      for (const moduleId of this.getModuleIds()) {
        for (const imported of this.getModuleInfo(moduleId)?.importedIds ?? []) {
          const list = importers.get(imported)
          if (list) list.push(moduleId)
          else importers.set(imported, [moduleId])
        }
      }
      const entries: string[] = []
      const modules: { id: string; importers: readonly string[] }[] = []
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        for (const moduleId of Object.keys(chunk.modules)) {
          modules.push({ id: moduleId, importers: importers.get(moduleId) ?? [] })
          if (this.getModuleInfo(moduleId)?.isEntry) entries.push(moduleId)
        }
      }
      const checked = Static.checkZeroGraph({
        entries,
        modules,
        importerEdges: importers,
        root: zero.resolved.root,
      })
      zeroReceipt = {
        integration: 'vite',
        graph: 'zero',
        entries: entries.sort(),
        moduleCount: modules.length,
        thestraluiModules: checked.thestraluiModules,
        forbidden: checked.forbidden,
        cssArtifact: null,
        identity: '',
        gzip: Object.fromEntries(
          Object.values(bundle)
            .filter((chunk) => chunk.type === 'chunk')
            .map((chunk) => [
              chunk.fileName,
              gzipSync(Buffer.from((chunk as any).code), { level: 9 }).length,
            ])
        ),
      }
    },

    async closeBundle() {
      if (!zero || this.environment.name !== 'client') return
      const outDir = path.resolve(config.root, this.environment.config.build.outDir)
      // one receipt per output directory, so a zero build and its negative
      // control never overwrite each other's evidence
      const receiptName = `vite-${path.basename(outDir)}`
      // Written in both modes and before the failure, so `report` and `enforce`
      // emit the identical list and only their exit differs.
      Static.writeZeroViolationReport(zero.resolved.outDir, receiptName, {
        integration: 'vite',
        mode: zero.isEnforcing ? 'enforce' : 'report',
        violations: zero.violations,
      })
      if (!zero.isEnforcing || zeroBuildFailed) return
      if (zero.violations.length) {
        throw new Error(Static.formatZeroViolations(zero.violations))
      }
      const islandOutputHashes: Record<string, string> = {}
      for (const island of zero.resolved.islands) {
        const built = await buildIsland({
          createPlugins: createThestralUIPlugins,
          island,
          controller: zero,
          root: config.root,
          outDir,
          mode: config.mode,
        })
        islandOutputHashes[island.id] = built.hash
      }

      // The plugin, not the app, injects the zero artifact's stylesheet link, so
      // an entry graph with no HTML entry strips the rules and loads nothing.
      if (zeroHtmlEntries === 0) {
        throw new Error(
          `[thestralui zero-runtime] the zero entry graph has no HTML entry, so the one generated CSS artifact ${zero.cssHref} is never loaded. Build a zero entry through its HTML document.`
        )
      }

      const css = finalizeZeroCSS(zero, outDir)
      const bridgeManifest = Static.canonicalizeBridgeManifest(
        Object.fromEntries(
          [...zero.bridges.entries()].sort(([left], [right]) => (left < right ? -1 : 1))
        )
      )
      const identityInputs = {
        runtimeLiteral: 'zero' as const,
        target: 'web' as const,
        configGeneration: `${pluginInstanceId}:${thestraluiLoader.getGeneration()}`,
        cssHash: css.hash,
        compilerVersion: Static.ZERO_COMPILER_VERSION,
        islandEntries: zero.resolved.islands.map((island) => island.module),
        bridgeManifestHash: Static.hashBridgeManifest(bridgeManifest),
        islandOutputHashes,
      }
      const identity = Static.hashZeroIdentity(identityInputs)

      if (!zeroReceipt) {
        throw new Error(
          `[thestralui zero-runtime] no module graph was recorded for the zero entry`
        )
      }
      zeroReceipt.cssArtifact = { path: css.href, hash: css.hash }
      zeroReceipt.identity = identity
      Static.writeZeroGraphReceipt(zero.resolved.outDir, receiptName, zeroReceipt)
      writeFileSync(
        path.join(zero.resolved.outDir, `${receiptName}.bridges.json`),
        `${JSON.stringify(
          { identity, identityInputs, cssGzip: css.gzip, bridges: bridgeManifest },
          null,
          2
        )}\n`
      )
      assertZeroGraph(zeroReceipt)
    },
  }

  // The compiled-global-CSS tier. `THESTRALUI_DID_OUTPUT_CSS` was already inlined
  // in the client environment, so this proves the artifact that replaces those
  // stripped rules exists, matches this build's config, and is in the graph.
  const globalCSSPlugin: Plugin = {
    name: 'thestralui-global-css',
    enforce: 'post',
    apply: 'build',

    async buildStart() {
      if (!globalCSS || this.environment.name !== 'client') return
      await thestraluiLoader.ensureFullConfigLoaded()
      const thestraluiConfig = await thestraluiLoader.getThestralUIConfig()
      if (!thestraluiConfig) {
        throw new Error(
          `[thestralui] outputCSS is set but the ThestralUI config did not evaluate, so no CSS artifact can be generated`
        )
      }
      globalCSSExpected = thestraluiConfig.getCSS()
    },

    generateBundle() {
      if (!globalCSS || this.environment.name !== 'client') return
      const failure = Static.checkGlobalCSSArtifact({
        cssPath: globalCSS.cssPath,
        expectedCSS: globalCSSExpected ?? '',
        loadedModuleIds: this.getModuleIds(),
        importHint: `Import it once from your client entry: import ${JSON.stringify(
          relativeImportSpecifier(config.root, globalCSS.cssPath)
        )}`,
      })
      if (failure) throw new Error(failure.message)
    },
  }

  return {
    plugins: [
      basePlugin,
      rnwLitePlugin,
      extractPlugin,
      sharedCompilerPlugin,
      zeroRuntimePlugin,
      globalCSSPlugin,
      thestraluiNativePlugin(thestraluiOptionsIn),
    ],
    loader: thestraluiLoader,
  }
}

/** Where the dev server's island bundles are built and served from. */
function zeroDevIslandDir(zero: ZeroRuntimeController) {
  return path.join(zero.resolved.outDir, 'dev')
}

function relativeImportSpecifier(from: string, to: string) {
  const relative = normalizePath(path.relative(from, to))
  return relative.startsWith('.') ? relative : `./${relative}`
}

export function thestraluiPlugin(
  options: ThestralUIVitePluginOptions = {}
): PluginOption {
  return createThestralUIPlugins(options).plugins
}
