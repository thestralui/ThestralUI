import Static from '@thestralui/compiler'
import type {
  IslandThemeBridge,
  ThestralUIOptions,
  ZeroCSSArtifact,
  ZeroGraphReceipt,
  ZeroIsland,
  ZeroRuntimeResolved,
  ZeroViolationSite,
} from '@thestralui/compiler'
import { gzipSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import type { createThestralUIPlugins } from './plugin'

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

/**
 * Vite's half of the zero-runtime mode.
 *
 * The plugin owns the one generated CSS artifact, runs each declared island as a
 * separate full-runtime child build, and proves the emitted zero graph contains
 * no forbidden ThestralUI module before it lets the build succeed.
 */

export const ZERO_CSS_FILENAME = 'thestralui-zero.css'
export const ZERO_ISLAND_DIRNAME = 'thestralui-islands'

// Only the build determines which files the dev server can read.
export function findDevIslandFile(bundles: { file: string }[], requestName: string) {
  return bundles.find(({ file }) => path.basename(file) === requestName)?.file
}

export interface ZeroIslandBuildContext {
  islandId: string
  artifact: ZeroCSSArtifact
}

export interface ZeroRuntimeController {
  /** The loaded build options, captured before the loader can be torn down. */
  options: ThestralUIOptions
  resolved: ZeroRuntimeResolved
  artifact: ZeroCSSArtifact
  cssHref: string
  bridges: Map<string, IslandThemeBridge[]>
  /** Every zero-contract violation seen this build, aggregated before failing. */
  violations: ZeroViolationSite[]
  /** Modules the zero transform ran on, for the erased-export gate. */
  transformed: Set<string>
  /** Erased exported declarator names, by declaring module. */
  erasedExports: Map<string, string[]>
  loaderIds: Map<string, string>
  islandModuleIds: Map<string, string>
  isEnforcing: boolean
}

const normalizePath = (value: string) => value.replace(/\\/g, '/')

/**
 * Import specifiers may or may not carry an extension, so both sides of the
 * island lookup are compared without one.
 */
export const zeroModuleKey = (value: string) =>
  normalizePath(value).replace(/\.(?:js|jsx|ts|tsx|mjs|cjs)$/, '')

export async function createZeroRuntimeController(
  options: ThestralUIOptions,
  root: string,
  base: string
): Promise<ZeroRuntimeController | null> {
  const resolved = await Static.resolveZeroRuntime(options, root)
  if (resolved.mode === 'off') return null
  Static.assertZeroIntegrationSupport('vite', resolved)

  const cssHref = `${base.endsWith('/') ? base : `${base}/`}${ZERO_CSS_FILENAME}`
  const artifact = new Static.ZeroCSSArtifact(resolved.cssPath)
  artifact.expectIslands(resolved.islands.map((island) => island.id))

  const configPath = path.isAbsolute(options.config || '')
    ? options.config!
    : path.resolve(root, options.config || 'thestralui.config.ts')

  for (const island of resolved.islands) {
    Static.writeIslandModules({
      island,
      integration: 'vite',
      configPath,
      scriptUrl: `${base.endsWith('/') ? base : `${base}/`}${ZERO_ISLAND_DIRNAME}/${island.id}.js`,
      cssHref,
    })
  }

  return {
    options,
    resolved,
    artifact,
    cssHref,
    bridges: new Map(),
    violations: [],
    transformed: new Set(),
    erasedExports: new Map(),
    loaderIds: new Map(
      resolved.islands.map((island) => [zeroModuleKey(island.loader), island.id])
    ),
    islandModuleIds: new Map(
      resolved.islands.map((island) => [zeroModuleKey(island.module), island.id])
    ),
    isEnforcing: resolved.mode === 'enforce',
  }
}

/**
 * Builds one island as a separate bundler invocation with
 * `THESTRALUI_RUNTIME='island'`. React is externalized to the handoff the generated
 * loader publishes, so both graphs share one React instance.
 */
export async function buildIsland(input: {
  createPlugins: typeof createThestralUIPlugins
  island: ZeroIsland
  controller: ZeroRuntimeController
  root: string
  outDir: string
  mode: string
}): Promise<{ file: string; hash: string }> {
  const { build } = await import('vite')

  const linked = Static.linkIslandHosts(input.root)
  const islandOutDir = path.join(input.outDir, ZERO_ISLAND_DIRNAME)
  await build({
    configFile: false,
    root: input.root,
    mode: 'production',
    logLevel: 'warn',
    define: {
      // THESTRALUI_RUNTIME='island' is defined by the plugin's own config hook
      'process.env.THESTRALUI_DID_OUTPUT_CSS': JSON.stringify('1'),
      // the island is a separately built artifact, never a dev asset, so it is
      // always a production build and always uses react/jsx-runtime
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    esbuild: { jsx: 'automatic', jsxDev: false },
    plugins: [
      {
        name: 'thestralui-island-hosts',
        enforce: 'pre',
        load(id) {
          const output = linked.get(id)
          if (output) return { code: output.code, map: JSON.stringify(output.map) }
        },
      },
      input.createPlugins({
        ...input.controller.options,
        outputCSS: null,
        experimental: {
          ...input.controller.options.experimental,
          zeroRuntime: undefined,
        },
        zeroIslandBuild: {
          islandId: input.island.id,
          artifact: input.controller.artifact,
        },
      }).plugins,
    ],
    build: {
      // a normal application build, not library mode: the island must go through
      // the same transform pipeline the zero entry does
      outDir: islandOutDir,
      emptyOutDir: false,
      cssCodeSplit: false,
      minify: input.mode === 'production',
      sourcemap: false,
      rollupOptions: {
        input: input.island.entry,
        external: Object.keys(Static.ISLAND_EXTERNAL_GLOBALS),
        output: {
          format: 'iife',
          name: `thestraluiIsland_${input.island.id}`,
          entryFileNames: `${input.island.id}.js`,
          globals: Static.ISLAND_EXTERNAL_GLOBALS,
          inlineDynamicImports: true,
        },
      },
    },
  })

  const file = path.join(islandOutDir, `${input.island.id}.js`)
  const result = await finalizeIslandScript(file, input.mode === 'production')
  input.controller.artifact.markIslandComplete(input.island.id)
  return result
}

export function finalizeZeroCSS(
  controller: ZeroRuntimeController,
  outDir: string
): { href: string; hash: string; bytes: number; gzip: number } {
  const written = controller.artifact.write()
  if (!written.complete) {
    throw new Error(
      `[thestralui zero-runtime] cannot derive THESTRALUI_DID_OUTPUT_CSS: the generated CSS artifact is missing ${written.missing.join(
        ', '
      )}`
    )
  }
  const css = controller.artifact.css()
  const target = path.join(outDir, ZERO_CSS_FILENAME)
  writeFileSync(target, css)
  return {
    href: controller.cssHref,
    hash: written.hash,
    bytes: Buffer.byteLength(css),
    gzip: gzipSync(Buffer.from(css), { level: 9 }).length,
  }
}

export function assertZeroGraph(receipt: ZeroGraphReceipt): void {
  if (receipt.forbidden.length === 0) return
  throw new Error(Static.formatZeroGraphFailure(receipt))
}
