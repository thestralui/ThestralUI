import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import esbuild from 'esbuild'
import FS from 'fs-extra'
import type { ThestralUIPlatform } from '../types'
import { staticEvaluationIgnorePlugin } from '../staticEvaluationIgnoredModules'
import { detectModuleFormat } from './detectModuleFormat'
import { esbuildAliasPlugin } from './esbuildAliasPlugin'
import { resolveWebOrNativeSpecificEntry } from './resolvePlatformEntry'
import { TsconfigPathsPlugin } from './esbuildTsconfigPaths'

const nodeRequire = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)

export const esbuildLoaderConfig = {
  '.js': 'jsx',
  '.png': 'dataurl',
  '.jpg': 'dataurl',
  '.jpeg': 'dataurl',
  '.svg': 'dataurl',
  '.gif': 'dataurl',
  '.webp': 'dataurl',
  '.woff2': 'dataurl',
  '.woff': 'dataurl',
  '.eot': 'dataurl',
  '.otf': 'dataurl',
  '.ttf': 'dataurl',
  '.mp4': 'file',
  '.mpeg4': 'file',
  '.mov': 'file',
  '.avif': 'file',
  '.wmv': 'file',
  '.webm': 'file',
  '.wav': 'file',
  '.aac': 'file',
  '.ogg': 'file',
  '.flac': 'file',
  '.node': 'empty',
} as const

const dataExtensions = (
  Object.keys(esbuildLoaderConfig) as (keyof typeof esbuildLoaderConfig)[]
)
  .filter(
    (k) => esbuildLoaderConfig[k] === 'file' || esbuildLoaderConfig[k] === 'dataurl'
  )
  .map((k) => k.slice(1))

export const esbuildIgnoreFilesRegex = new RegExp(`.(${dataExtensions.join('|')})$`, 'i')

/**
 * For internal loading of new files
 */

type Props = Omit<Partial<esbuild.BuildOptions>, 'entryPoints'> & {
  outfile: string
  entryPoints: string[]
  resolvePlatformSpecificEntries?: boolean
  dangerouslyIgnoreStaticEvaluationModules?: string[]
  nativePlatform?: 'ios' | 'android' | 'macos'
}

function getESBuildConfig(
  {
    entryPoints,
    resolvePlatformSpecificEntries,
    dangerouslyIgnoreStaticEvaluationModules = [],
    nativePlatform,
    define: callerDefine,
    conditions: callerConditions = [],
    ...options
  }: Props,
  platform: ThestralUIPlatform,
  aliases?: Record<string, string>
) {
  if (process.env.DEBUG?.startsWith('thestralui')) {
    console.info(`Building`, entryPoints)
  }

  const resolvedEntryPoints = !resolvePlatformSpecificEntries
    ? entryPoints
    : entryPoints.map((entry) => resolveWebOrNativeSpecificEntry(entry, platform))

  // detect format from entry points if not explicitly provided by caller
  const detectedFormat = options.format || detectEntryFormat(resolvedEntryPoints[0])

  // inline platform env vars for the bundled config + components.
  // the bundled output runs in node afterward (CSS extraction time), at which
  // point process.env reflects whatever the build tool's parent process had —
  // not necessarily the platform we're bundling for. inlining via esbuild's
  // define makes the bundle self-consistent regardless of host env, which
  // matters most for vite/vxrn (which doesn't set THESTRALUI_TARGET globally
  // because the same plugin handles native too) and for any code in the bundle
  // graph that reads EXPO_OS (expo-modules-core's Platform.OS, etc.).
  const device = JSON.stringify(nativePlatform || process.env.EXPO_OS || 'ios')
  const platformDefines: Record<string, string> =
    platform === 'web'
      ? {
          'process.env.THESTRALUI_TARGET': '"web"',
          'process.env.EXPO_OS': '"web"',
        }
      : {
          'process.env.THESTRALUI_TARGET': '"native"',
          // Static descriptors and the native host facade must agree before setup.
          ...(nativePlatform && { 'process.env.EXPO_OS': device }),
        }

  const res: esbuild.BuildOptions = {
    bundle: true,
    entryPoints: resolvedEntryPoints,
    format: detectedFormat,
    define: {
      ...platformDefines,
      ...callerDefine,
    },
    conditions: [
      'thestralui-compiler',
      ...(platform === 'native' ? ['react-native'] : []),
      ...callerConditions,
    ],
    ...(platform === 'native'
      ? {
          mainFields: ['react-native', 'module', 'main'],
        }
      : {}),
    // for ESM: prefer "module" field for resolution, add require() shim for bundled CJS deps
    ...(detectedFormat === 'esm'
      ? {
          ...(platform === 'web' ? { mainFields: ['module', 'main'] } : {}),
          banner: {
            js: 'import { createRequire as __cr } from "module"; const require = __cr(import.meta.url);',
          },
        }
      : {}),
    target: 'node24',
    jsx: 'transform',
    jsxFactory: 'react',
    allowOverwrite: true,
    keepNames: true,
    resolveExtensions: [
      ...(platform === 'web'
        ? ['.web.tsx', '.web.ts', '.web.jsx', '.web.js']
        : ['.native.tsx', '.native.ts', '.native.jsx', '.native.js']),
      '.tsx',
      '.ts',
      '.jsx',
      '.js',
    ],
    platform: 'node',
    tsconfigRaw: {
      compilerOptions: {
        jsx: 'react-jsx',
      },
    },
    loader: esbuildLoaderConfig,
    logLevel: 'warning',
    plugins: [
      TsconfigPathsPlugin(),
      staticEvaluationIgnorePlugin(dangerouslyIgnoreStaticEvaluationModules),

      // handle ESM-only features that can't be used with CJS output
      {
        name: 'handle-esm-features',
        setup(build) {
          // only apply transforms for CJS output - ESM supports these natively
          const isCjs =
            build.initialOptions.format === 'cjs' || !build.initialOptions.format

          build.onLoad({ filter: /\.(ts|tsx|js|jsx|mjs)$/ }, (args) => {
            // skip if ESM output - import.meta and top-level await work natively
            if (!isCjs) {
              return null
            }

            // skip most node_modules
            if (
              args.path.includes('node_modules') &&
              !args.path.includes('@thestralui')
            ) {
              return null
            }

            let contents = readFileSync(args.path, 'utf8')
            let modified = false

            // transform import.meta.env -> process.env (Vite-style env vars)
            if (contents.includes('import.meta.env')) {
              contents = contents.replace(/import\.meta\.env/g, 'process.env')
              modified = true
            }

            // transform import.meta.url -> "" (not needed for static extraction)
            if (contents.includes('import.meta.url')) {
              contents = contents.replace(/import\.meta\.url/g, '""')
              modified = true
            }

            // transform import.meta.main -> false
            if (contents.includes('import.meta.main')) {
              contents = contents.replace(/import\.meta\.main/g, 'false')
              modified = true
            }

            if (modified) {
              return {
                contents,
                loader: args.path.endsWith('.tsx')
                  ? 'tsx'
                  : args.path.endsWith('.ts')
                    ? 'ts'
                    : args.path.endsWith('.jsx')
                      ? 'jsx'
                      : 'js',
              }
            }

            return null
          })
        },
      },

      {
        name: 'external',
        setup(build) {
          if (platform === 'native') {
            const lite = JSON.stringify(
              nodeRequire.resolve('@thestralui/web/react-native-compat/index')
            )
            build.onResolve({ filter: /^react-native$/ }, () => ({
              path: 'react-native',
              namespace: 'thestralui-native-evaluation',
            }))
            build.onLoad(
              { filter: /.*/, namespace: 'thestralui-native-evaluation' },
              () => ({
                // The host exports web defaults. Override the native values
                // in this bundle only so concurrent Metro builds stay isolated.
                contents: `export * from ${lite}
import { Platform as host } from ${lite}
import { getNativeColorFactories, getNativeEvaluationPlatform } from ${JSON.stringify(nodeRequire.resolve('@thestralui/web/nativeColors'))}
export const Platform = { ...host, ...getNativeEvaluationPlatform(${device}) }
export const { PlatformColor, DynamicColorIOS } = getNativeColorFactories(${device})`,
                loader: 'js',
                resolveDir: build.initialOptions.absWorkingDir || process.cwd(),
              })
            )
          }
          // The compiler evaluates one shared styling implementation per target.
          // Other entries (like thestralui/presets/v6) must be bundled in to avoid
          // ESM race conditions when multiple threads require() them concurrently
          // A local design system can re-export the whole umbrella. Follow
          // the native descriptor bundle for those imports as well, so browser
          // accessibility defaults cannot leak into native host props.
          if (platform === 'native') {
            build.onResolve({ filter: /^thestralui$/ }, (args) => {
              if (args.kind === 'entry-point') return null
              return {
                path: nodeRequire.resolve('thestralui/native', {
                  paths: [args.resolveDir],
                }),
                external: true,
              }
            })
          }
          // Native descriptors own the active config. Keep their live bindings
          // for shared names while retaining the entire public styling surface.
          const stylingNamespace = 'thestralui-native-styling'
          build.onResolve({ filter: /^thestralui\/styling$/ }, (args) => {
            if (args.kind === 'entry-point') return null
            if (platform === 'web') return { path: args.path, external: true }
            return { path: args.resolveDir, namespace: stylingNamespace }
          })
          build.onLoad({ filter: /.*/, namespace: stylingNamespace }, (args) => {
            const options = {
              paths: [args.path],
              conditions: new Set([
                'node',
                'require',
                'thestralui-compiler',
                'react-native',
              ]),
            }
            const styling = nodeRequire.resolve('thestralui/styling', options)
            // Shared descriptors must come from the exact native host selected
            // for the root above. The compiler condition on a subpath can
            // resolve a different module instance than the root's host.
            const native = nodeRequire.resolve('thestralui/native', {
              paths: options.paths,
            })
            return {
              contents: `const styling = require(${JSON.stringify(styling)})
const native = require(${JSON.stringify(native)})
const bindings = Object.getOwnPropertyDescriptors(styling)
for (const name of Object.keys(bindings)) {
  if (Object.hasOwn(native, name)) bindings[name] = Object.getOwnPropertyDescriptor(native, name)
}
bindings.isIos = { enumerable: true, value: ${device} === 'ios' }
bindings.isAndroid = { enumerable: true, value: ${device} === 'android' }
module.exports = Object.defineProperties({}, bindings)`,
              loader: 'js',
            }
          })
          build.onResolve({ filter: /.*/, namespace: stylingNamespace }, (args) => ({
            path: args.path,
            external: true,
          }))

          build.onResolve({ filter: /react-native\/package.json$/ }, () => {
            return {
              path: 'react-native/package.json',
              external: true,
            }
          })

          build.onResolve({ filter: /^(react-native|react-native\/.*)$/ }, (args) => {
            return {
              path: args.path.replace(
                /^react-native/,
                '@thestralui/web/react-native-compat/index'
              ),
              external: true,
            }
          })

          // externalize animation libraries - not needed for static extraction
          build.onResolve({ filter: /^(framer-motion|motion)/ }, (args) => {
            return {
              path: args.path,
              external: true,
            }
          })
        },
      },
      esbuildAliasPlugin({
        ...aliases,
      }),
    ],
    ...options,
  }

  return res
}

function detectEntryFormat(entryPoint: string): esbuild.BuildOptions['format'] {
  // file path - detect from file/package.json
  if (entryPoint.startsWith('/') || entryPoint.startsWith('.')) {
    return detectModuleFormat(entryPoint)
  }
  // bare module specifier - check package.json type field
  try {
    const parts = entryPoint.split('/')
    const name = entryPoint.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
    const pkgJsonPath = nodeRequire.resolve(name + '/package.json')
    const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf-8'))
    return pkg.type === 'module' ? 'esm' : 'cjs'
  } catch {
    return 'cjs'
  }
}

export async function esbundleThestralUIConfig(
  props: Props,
  platform: ThestralUIPlatform,
  aliases?: Record<string, string>
) {
  const config = getESBuildConfig(props, platform, aliases)

  // build to memory first, then write atomically (temp file + rename)
  // to prevent other threads from reading partially-written files.
  // The suffix is per call, not per process: two bundles of the same config in
  // one process (or one worker thread) shared a temp path, and whichever
  // renamed first left the other renaming a file that no longer existed.
  const tmpFile = `${props.outfile}.tmp.${process.pid}-${randomBytes(6).toString('hex')}`

  const result = await esbuild
    .build({
      ...config,
      outfile: tmpFile,
    })
    .catch(async (err) => {
      // a failed build can still leave a partial temp file behind
      await FS.remove(tmpFile).catch(() => {})
      throw err
    })

  // atomic rename prevents other threads from reading partial files
  await FS.rename(tmpFile, props.outfile)

  return result
}
