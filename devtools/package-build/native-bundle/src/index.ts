import { build } from 'vite'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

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

  const lite = fileURLToPath(
    import.meta.resolve('@thestralui/web/react-native-compat/index')
  )
  const entryPath = resolve(cwd, entry)

  const defaultDefine = {
    'process.env.THESTRALUI_TARGET': JSON.stringify('native'),
    'process.env.NODE_ENV': JSON.stringify('production'),
    'process.env.THESTRALUI_IS_CORE_NODE': JSON.stringify('1'),
  }

  // For test bundles, the test runner supplies react-native.
  // For production bundles, bundle the browser compatibility layer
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
          // browser alias doesn't export. externalize so the bundler
          // doesn't try to resolve it (same as reanimated/worklets above).
          /^react-native-safe-area-context($|\/)/,
          // Reanimated's internal code requires react-native/Libraries/Renderer/shims/ReactFabric
          // which doesn't exist in the web bundle. Externalize it so the bundler doesn't try to resolve it.
          /^react-native\/(?:Libraries|src)\//,
        ]
  ) as Array<string | RegExp>
  external.push(...extraExternal)
  const alias = isTest
    ? []
    : [
        { find: /^react-native$/, replacement: lite },
        {
          find: /^@thestralui\/react-native-svg(?:\/index\.native)?$/,
          replacement: fileURLToPath(import.meta.resolve('@thestralui/web/svg')),
        },
      ]

  await build({
    configFile: false,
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
