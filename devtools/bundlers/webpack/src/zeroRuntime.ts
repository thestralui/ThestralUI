import Static from '@thestralui/compiler'
import { linkedModuleLoaderPath } from './linkedModule'
import type {
  IslandThemeBridge,
  ThestralUIOptions,
  ZeroCSSArtifact,
  ZeroIsland,
  ZeroRuntimeResolved,
  ZeroViolationSite,
} from '@thestralui/compiler'
import { createRequire } from 'node:module'
import path from 'node:path'
import type { Compiler, LoaderContext, Module } from 'webpack'

const nodeRequire = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)
const { finalizeIslandScript } = nodeRequire(
  path.join(
    path.dirname(nodeRequire.resolve('@thestralui/compiler/package.json')),
    'src/static/node/island-script.cjs'
  )
) as {
  finalizeIslandScript(
    file: string,
    production: boolean
  ): Promise<{ file: string; hash: string }>
}

export const ZERO_CSS_FILENAME = 'thestralui-zero.css'
const ZERO_ISLAND_DIRNAME = 'thestralui-islands'

export interface WebpackZeroController {
  options: ThestralUIOptions
  resolved: ZeroRuntimeResolved
  artifact: ZeroCSSArtifact
  cssHref: string
  root: string
  /** Directory the artifact and island bundles are published from. */
  publicDir: string
  bridges: Map<string, IslandThemeBridge[]>
  violations: ZeroViolationSite[]
  loaderIds: Map<string, string>
  islandModuleIds: Map<string, string>
  /** Modules whose loader actually ran this build, for the warm-cache receipt. */
  loaderModules: Set<string>
  /** False in `report` mode, where the analysis runs and nothing else changes. */
  isEnforcing: boolean
  /** Content hash of the evaluated config's CSS, part of the artifact identity. */
  configHash: string
}

const normalizePath = (value: string) => value.replace(/\\/g, '/')

export const zeroModuleKey = (value: string) =>
  normalizePath(value).replace(/\.(?:js|jsx|ts|tsx|mjs|cjs)$/, '')

// Webpack passes the same params object to beforeCompile, the loader's
// compilation and afterEmit. The identity key works across the ESM plugin and
// CJS loader without keeping any build state on the process or project root.
const buildKey = Symbol.for('thestralui.webpack.compilation')

interface WebpackBuild {
  zero: WebpackZeroController | null
  island?: string
  index: number
  frontend: InstanceType<typeof Static.CompilerFrontend>
  load: typeof Static.loadThestralUI
  expectedCSS?: string
}

type BuildOwner = { [buildKey]?: WebpackBuild }

function projectLoader(): WebpackBuild['load'] {
  const projects = new Map<string, ReturnType<typeof Static.loadThestralUI>>()
  return (options, rebuild) => {
    const key = JSON.stringify([
      options.root,
      options.config,
      options.components,
      options.outputCSS,
      options.dangerouslyIgnoreStaticEvaluationModules,
    ])
    let project = projects.get(key)
    if (!project || rebuild) {
      project = Static.loadThestralUI(options, rebuild)
      projects.set(key, project)
    }
    return project
  }
}

export function webpackBuild(
  params: object,
  options: ThestralUIOptions,
  root: string
): WebpackBuild {
  return ((params as BuildOwner)[buildKey] ??= {
    zero: createWebpackZeroController(options, root),
    index: 0,
    frontend: new Static.CompilerFrontend(),
    load: projectLoader(),
  })
}

// Island builds are separate webpack invocations. Give only this child the
// parent's artifact and evaluated config, never a shared "current island" flag.
export function bindWebpackIsland(params: object, parent: WebpackBuild, island: string) {
  ;(params as BuildOwner)[buildKey] = {
    zero: parent.zero,
    island,
    index: 0,
    frontend: new Static.CompilerFrontend(),
    load: parent.load,
  }
}

function createWebpackZeroController(
  options: ThestralUIOptions,
  root: string
): WebpackZeroController | null {
  const resolved = Static.resolveZeroRuntimeSync(options, root)
  if (resolved.mode === 'off') return null
  Static.assertZeroIntegrationSupport('next-webpack', resolved)

  const publicDir = path.join(root, 'public')
  const cssHref = `/${ZERO_CSS_FILENAME}`
  const artifact = new Static.ZeroCSSArtifact(resolved.cssPath)
  artifact.expectIslands(resolved.islands.map((island) => island.id))

  const configPath = path.isAbsolute(options.config || '')
    ? options.config!
    : path.resolve(root, options.config || 'thestralui.config.ts')

  for (const island of resolved.islands) {
    Static.writeIslandModules({
      island,
      integration: 'next-webpack',
      configPath,
      scriptUrl: `/${ZERO_ISLAND_DIRNAME}/${island.id}.js`,
      cssHref,
    })
  }

  return {
    options,
    resolved,
    artifact,
    cssHref,
    root,
    publicDir,
    bridges: new Map(),
    violations: [],
    loaderIds: new Map(
      resolved.islands.map((island) => [zeroModuleKey(island.loader), island.id])
    ),
    islandModuleIds: new Map(
      resolved.islands.map((island) => [zeroModuleKey(island.module), island.id])
    ),
    loaderModules: new Set(),
    isEnforcing: resolved.mode === 'enforce',
    configHash: '',
  }
}

/**
 * One module's zero-build side effects, carried on webpack's own module record.
 *
 * The loader contributes a module's atomic CSS, theme-bridge rules and contract
 * violations to the build; webpack's module cache skips the loader on a warm
 * build, so a build that read those only from the loader's return path emitted
 * an artifact missing every rule it never collected while still deriving
 * THESTRALUI_DID_OUTPUT_CSS from it, and silently dropped violations that must
 * fail the build. `buildInfo` is restored with the cached module, so the facts
 * travel with the thing they describe instead of in a second cache that could
 * disagree with it.
 */
export interface ZeroModuleBuildInfo {
  /** Island id when this module belongs to an island compilation, else null. */
  island: string | null
  css: string
  bridgeCSS: [string, string][]
  bridges: [string, IslandThemeBridge[]][]
  violations: ZeroViolationSite[]
  /** Exported declarators erasure removed from this module. */
  erasedExports: string[]
}

const BUILD_INFO_KEY = 'thestraluiZero'

export function publishZeroBuildInfo(
  controller: WebpackZeroController,
  context: LoaderContext<unknown>,
  info: ZeroModuleBuildInfo
): void {
  const buildInfo = (context as any)._module?.buildInfo
  if (!buildInfo) {
    throw new Error(
      `[thestralui zero-runtime] webpack gave the ThestralUI loader no module record for ${context.resourcePath}, so this module's CSS could not be carried into the one generated artifact.`
    )
  }
  buildInfo[BUILD_INFO_KEY] = info
  controller.loaderModules.add(context.resourcePath)
}

function readZeroBuildInfo(module: Module): ZeroModuleBuildInfo | null {
  return ((module as any)?.buildInfo?.[BUILD_INFO_KEY] as ZeroModuleBuildInfo) ?? null
}

/**
 * Every module in a compilation, including the ones scope hoisting swallowed.
 *
 * `compilation.modules` reports a ConcatenatedModule in place of the modules it
 * merged, and in a production Next build most app pages are inside one. Reading
 * only the top level finds `_app` but not the page that imported the violation,
 * which reads as a clean build.
 */
export function* flattenModules(modules: Iterable<Module>): Generator<Module> {
  for (const module of modules) {
    yield module
    const inner = (module as any).modules as Module[] | undefined
    if (inner) yield* flattenModules(inner)
  }
}

/**
 * Replays every module's recorded side effects into the artifact, whether its
 * loader ran this build or webpack restored it from cache.
 */
export function collectZeroBuildInfo(
  controller: WebpackZeroController,
  modules: Iterable<Module>
): {
  modules: number
  restored: number
  transformed: Set<string>
  erasedExports: Map<string, string[]>
} {
  let seen = 0
  let restored = 0
  const transformed = new Set<string>()
  const erasedExports = new Map<string, string[]>()
  // One module can appear twice in a flattened walk: concatenated inside one
  // chunk and standalone in another. Its CSS is keyed by resource and would
  // survive that, but its violations would be reported once per appearance.
  const visited = new Set<string>()
  for (const module of flattenModules(modules)) {
    const info = readZeroBuildInfo(module)
    if (!info) continue
    const resource = (module as any).resource as string
    if (visited.has(resource)) continue
    visited.add(resource)
    seen++
    if (!controller.loaderModules.has(resource)) restored++
    if (info.island) {
      controller.artifact.setIslandModuleCSS(info.island, resource, info.css)
      continue
    }
    transformed.add(resource)
    if (info.erasedExports.length) erasedExports.set(resource, info.erasedExports)
    controller.artifact.setZeroModuleCSS(resource, info.css)
    for (const [identifier, rules] of info.bridgeCSS) {
      controller.artifact.setBridgeRules(identifier, rules)
    }
    Static.mergeIslandBridges(controller.bridges, new Map(info.bridges))
    controller.violations.push(...info.violations)
  }
  return { modules: seen, restored, transformed, erasedExports }
}

/**
 * Builds one island as a separate webpack compilation with
 * `THESTRALUI_RUNTIME='island'`. React is externalized to the handoff the generated
 * loader publishes, so both graphs share one React instance.
 */
export async function buildWebpackIsland(input: {
  island: ZeroIsland
  parent: WebpackBuild
  webpack: typeof import('webpack')
  mode: 'development' | 'production'
  resolve: Compiler['options']['resolve']
  moduleRules: unknown[]
  /** The parent compilation's DefinePlugin and ProvidePlugin definitions. */
  defines: { define: Record<string, unknown>; provide: Record<string, unknown> }
}): Promise<{ file: string; hash: string }> {
  const { parent, island } = input
  const controller = parent.zero!
  const linked = Static.linkIslandHosts(controller.root)
  const outputPath = path.join(controller.publicDir, ZERO_ISLAND_DIRNAME)
  await new Promise<void>((resolve, reject) => {
    input.webpack(
      {
        mode: input.mode,
        devtool: false,
        entry: island.entry,
        context: controller.root,
        target: 'web',
        resolve: input.resolve as any,
        module: {
          rules: [
            {
              enforce: 'pre',
              include: (file: string) => linked.has(file),
              use({ resource }: { resource: string }) {
                const { code, map } = linked.get(resource)!
                return [
                  {
                    loader: linkedModuleLoaderPath,
                    options: { code, map: JSON.stringify(map) },
                  },
                ]
              },
            },
            ...(input.moduleRules as any),
          ],
        },
        // 'global' plus segment arrays, because webpack treats a dotted
        // external string as one literal property name
        externalsType: 'global',
        externals: { ...Static.ISLAND_EXTERNAL_GLOBAL_PATHS },
        output: {
          path: outputPath,
          filename: `${island.id}.js`,
          iife: true,
          library: { type: 'var', name: `thestraluiIsland_${island.id}` },
        },
        plugins: [
          (compiler) => {
            compiler.hooks.thisCompilation.tap('ThestralUIIsland', (_, params) => {
              bindWebpackIsland(params, parent, island.id)
            })
          },
          new input.webpack.ProvidePlugin(input.defines.provide as any),
          new input.webpack.DefinePlugin({
            // The island handoff already requires globalThis. Resolve browser
            // global references without pulling in webpack's legacy fallback.
            global: 'globalThis',
            // the parent compilation's env surface first, so the island sees the
            // same `process.env` shape the zero entry was built against
            ...input.defines.define,
            'process.env.THESTRALUI_RUNTIME': JSON.stringify('island'),
            'process.env.THESTRALUI_DID_OUTPUT_CSS': JSON.stringify('1'),
            'process.env.THESTRALUI_TARGET': JSON.stringify('web'),
            'process.env.THESTRALUI_IS_SERVER': JSON.stringify(''),
            'process.env.THESTRALUI_ENVIRONMENT': JSON.stringify('client'),
            'process.env.IS_STATIC': JSON.stringify(''),
            'process.env.NODE_ENV': JSON.stringify('production'),
            __DEV__: JSON.stringify(false),
          }),
        ],
      },
      (error, stats) => {
        if (error) return reject(error)
        if (stats?.hasErrors()) {
          return reject(new Error(stats.toString({ all: false, errors: true })))
        }
        // the island's own modules carry their atomic CSS the same way the
        // zero graph's do, so a cached island module still contributes
        if (stats) collectZeroBuildInfo(controller, stats.compilation.modules)
        resolve()
      }
    )
  })

  const file = path.join(outputPath, `${island.id}.js`)
  const result = await finalizeIslandScript(file, input.mode === 'production')
  controller.artifact.markIslandComplete(island.id)
  return result
}

/**
 * The parent compilation's environment substitutions and module shims.
 *
 * The island is a separate compilation of the same app, so it must be built
 * against the same environment. Next covers browser `process` with a
 * ProvidePlugin shim rather than by defining every key, so inheriting only the
 * DefinePlugin leaves the island throwing `process is not defined` on load.
 */
export function collectDefinitions(compiler: Compiler): {
  define: Record<string, unknown>
  provide: Record<string, unknown>
} {
  const define: Record<string, unknown> = {}
  const provide: Record<string, unknown> = {}
  for (const plugin of compiler.options.plugins ?? []) {
    const candidate = plugin as { definitions?: Record<string, unknown> } | undefined
    if (!candidate?.definitions) continue
    if (plugin?.constructor?.name === 'DefinePlugin') {
      Object.assign(define, candidate.definitions)
    } else if (plugin?.constructor?.name === 'ProvidePlugin') {
      Object.assign(provide, candidate.definitions)
    }
  }
  return { define, provide }
}
