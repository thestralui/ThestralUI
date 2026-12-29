import { build, type Plugin } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { resolve, dirname } from 'node:path'

export interface BundleOptions {
  /**
   * Entry point file path (absolute or relative to cwd)
   */
  entry: string

  /**
   * Output directory (relative to cwd)
   * @default 'dist'
   */
  outDir?: string

  /**
   * Output filename
   * @default 'native.cjs'
   */
  fileName?: string

  /**
   * Working directory
   * @default process.cwd()
   */
  cwd?: string

  /**
   * Environment variables to define
   */
  define?: Record<string, string>

  /**
   * Whether to minify the output
   * @default false
   */
  minify?: boolean

  /**
   * Whether this is a test bundle
   * Leave react-native external so the test runner can provide its mocks.
   * @default false
   */
  isTest?: boolean

  /**
   * Additional package ids to preserve as runtime dependencies.
   */
  external?: Array<string | RegExp>
}

function workspaceAliases(cwd: string, entryPath: string, plugins: Plugin[]) {
  const manifest = resolve(cwd, 'package.json')
  if (!existsSync(manifest)) return []
  const { name, source } = JSON.parse(readFileSync(manifest, 'utf8'))
  if (typeof source !== 'string' || resolve(cwd, source) !== entryPath) return []

  // The native afterBuild runs before the package builder publishes dist.
  // Resolve the UI package's own unstyled entry from the same source tree.
  if (name === 'thestralui') {
    // Sheet, native and the animation helpers project the same runtime.
    // Only coalesce these specific, byte-identical leaves.
    const fromApp = createRequire(entryPath)
    const sheet = fromApp.resolve('@thestralui/sheet/package.json')
    const fromSheet = createRequire(sheet)
    const inputs = [
      sheet,
      fromSheet.resolve('@thestralui/native/package.json'),
      fromSheet.resolve('@thestralui/animation-helpers/package.json'),
    ].map((path) => resolve(dirname(path), 'dist/esm/runtime.native.js'))
    if (inputs.every(existsSync)) {
      const [runtime] = inputs
      const source = readFileSync(runtime)
      if (inputs.every((path) => readFileSync(path).equals(source))) {
        plugins.push({
          name: 'thestralui-shared-runtime',
          enforce: 'pre',
          resolveId(id, importer) {
            if (
              id === './runtime.native.js' &&
              importer &&
              inputs.includes(resolve(dirname(importer), id))
            )
              return runtime
          },
        })
      }
    }
    return [
      { find: /^thestralui\/unstyled$/, replacement: resolve(cwd, 'src/unstyled.ts') },
    ]
  }

  // Compile both core bundles from the projected sources in one pass.
  if (name !== '@thestralui/core') return []
  try {
    const webManifest = createRequire(entryPath).resolve('@thestralui/web/package.json')
    const web = resolve(dirname(webManifest), 'src')
    const fromWeb = createRequire(webManifest)
    const dependency = (pkg: string) =>
      resolve(dirname(fromWeb.resolve(`@thestralui/${pkg}/package.json`)), 'src')
    const native = dependency('native')
    const runtime = resolve(web, 'runtime.ts')
    const aliases = [
      {
        find: /^@thestralui\/web(?=$|\/(?:internal-runtime|typography)$)/,
        replacement: web,
      },
      { find: /^@thestralui\/native$/, replacement: resolve(native, 'index.ts') },
      {
        find: /^@thestralui\/helpers$/,
        replacement: resolve(dependency('helpers'), 'index.ts'),
      },
      {
        find: /^@thestralui\/style-grammar\/runtime$/,
        replacement: resolve(dependency('style-grammar'), 'runtime.ts'),
      },
    ]
    if (
      ![
        runtime,
        resolve(web, 'index.ts'),
        resolve(web, 'internal-runtime.ts'),
        resolve(web, 'typography.ts'),
        ...aliases.map(({ replacement }) => replacement),
      ].every(existsSync)
    )
      return []

    // Web and native project the same runtime leaf. Only redirect native's copy.
    plugins.push({
      name: 'thestralui-shared-runtime',
      enforce: 'pre',
      resolveId(id, importer) {
        if (id === './runtime' && importer && dirname(importer) === native) return runtime
      },
    })
    return aliases
  } catch {
    return []
  }
}

/**
 * Bundle a ThestralUI package for React Native using Vite
 */
export async function bundleNative(options: BundleOptions): Promise<void> {
  const {
    entry,
    outDir = 'dist',
    fileName = 'native.cjs',
    cwd = process.cwd(),
    define = {},
    minify = false,
    isTest = false,
    external: extraExternal = [],
  } = options

  const resolvePath = (name: string) => {
    try {
      return fileURLToPath(import.meta.resolve(name))
    } catch {
      // Fallback for packages that might not be resolvable
      return name
    }
  }

  const resolvePackageDir = (name: string) => {
    try {
      const pkgJson = fileURLToPath(import.meta.resolve(`${name}/package.json`))
      return dirname(pkgJson)
    } catch {
      return name
    }
  }

  const rnwl = resolvePath('@thestralui/react-native-web-lite')
  const rnwlDir = resolvePackageDir('@thestralui/react-native-web-lite')
  const entryPath = resolve(cwd, entry)

  const defaultDefine = {
    'process.env.THESTRALUI_TARGET': JSON.stringify('native'),
    'process.env.NODE_ENV': JSON.stringify('production'),
    'process.env.THESTRALUI_IS_CORE_NODE': JSON.stringify('1'),
  }

  // For test bundles, the test runner supplies react-native.
  // For production bundles, bundle react-native-web-lite
  // Note: react and all its subpaths (jsx-runtime, compiler-runtime, etc.) must be external
  const external = (
    isTest
      ? [/^react($|\/)/, /^react-native($|\/)/]
      : [
          /^react($|\/)/,
          /^react-native-reanimated($|\/)/,
          /^react-native-worklets($|\/)/,
          // safe-area-context is a native runtime dep provided by the app; its
          // source imports TurboModuleRegistry from react-native, which the
          // react-native-web-lite alias doesn't export. externalize so the bundler
          // doesn't try to resolve it (same as reanimated/worklets above).
          /^react-native-safe-area-context($|\/)/,
          // Reanimated's internal code requires react-native/Libraries/Renderer/shims/ReactFabric
          // which doesn't exist in the web bundle. Externalize it so the bundler doesn't try to resolve it.
          /react-native\/Libraries\//,
        ]
  ) as Array<string | RegExp>
  external.push(...extraExternal)
  const plugins: Plugin[] = []
  const alias = workspaceAliases(cwd, entryPath, plugins)
  if (!isTest) {
    alias.push(
      { find: /^react-native$/, replacement: rnwl },
      { find: /^react-native\/(.+)$/, replacement: `${rnwlDir}/src/$1` }
    )
  }

  await build({
    configFile: false,
    plugins,
    root: cwd,
    build: {
      lib: {
        entry: entryPath,
        name: 'ThestralUINativeBundle',
        fileName: () => fileName,
        formats: ['cjs'],
      },
      outDir,
      emptyOutDir: false,
      rollupOptions: {
        external,
        output: {
          // Ensure CommonJS output
          format: 'cjs',
          exports: 'named',
          // React diagnostics and component registration use function names.
          keepNames: minify,
        },
      },
      target: 'es2015',
      minify,
    },
    resolve: {
      // Prefer react-native exports
      mainFields: ['react-native', 'module', 'main'],
      extensions: [
        '.native.ts',
        '.native.tsx',
        '.native.js',
        '.ts',
        '.tsx',
        '.js',
        '.jsx',
      ],
      conditions: ['react-native', 'import', 'module', 'default'],
      alias,
    },
    define: {
      ...defaultDefine,
      ...define,
    },
    logLevel: 'warn',
  })
}

/**
 * CLI entry point for running as a script
 */
export async function runCLI() {
  const args = process.argv.slice(2)

  if (args.length === 0) {
    console.error('Usage: native-bundle <entry-file> [output-file]')
    process.exit(1)
  }

  const entry = args[0]
  const fileName = args[1] || 'native.cjs'

  console.log(`Bundling ${entry} -> dist/${fileName}`)

  try {
    await bundleNative({ entry, fileName })
    console.log('✓ Bundle created successfully')
  } catch (error) {
    console.error('✗ Bundle failed:', error)
    process.exit(1)
  }
}
