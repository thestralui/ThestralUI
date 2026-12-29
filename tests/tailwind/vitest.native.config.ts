import { createRequire } from 'node:module'
import { defineConfig } from 'vitest/config'

const require = createRequire(import.meta.url)

// native runs the same sources through react-native resolution, so `isWeb` is false
// and the frontend takes its native branches (dropped web-only passthrough classes,
// numeric coercion for react native's style types)
export default defineConfig({
  define: {
    'process.env.THESTRALUI_TARGET': JSON.stringify('native'),
    // react native's global, read by reanimated
    __DEV__: 'true',
  },
  ssr: {
    resolve: {
      conditions: ['react-native', 'import', 'module', 'default'],
    },
  },
  resolve: {
    // relative sources imported by tests (the default config's `./animations`) must
    // pick their .native variant, same as metro would
    extensions: [
      '.native.tsx',
      '.native.ts',
      '.native.js',
      '.native.jsx',
      '.cjs',
      '.js',
      '.ts',
      '.jsx',
      '.tsx',
      '.json',
    ],
    alias: [
      // the default config animates with reanimated on native: use its mocks, same as
      // the shared native test config (vite-plugin-internal getConfig)
      {
        find: /^react-native-reanimated$/,
        replacement: require.resolve('react-native-reanimated/src/mock.ts'),
      },
      {
        find: /^react-native-worklets$/,
        replacement: require.resolve('react-native-worklets/lib/module/mock.js'),
      },
      {
        find: /^react-native$/,
        replacement: require.resolve('@thestralui/test-native'),
      },
      {
        find: /^react-native\/.*$/,
        replacement: require.resolve('@thestralui/test-native'),
      },
    ],
  },
  test: {
    globals: true,
    server: {
      deps: {
        // let vite resolve thestralui's .native.js graph instead of node's cjs loader
        inline: [
          /\bthestralui\//,
          /react-native-svg/,
          /react-native-(?:reanimated|worklets)/,
        ],
      },
    },
    environment: 'node',
    // runs reanimated's mock on its JS module instead of the native one
    setupFiles: [
      require.resolve('../support/vite-plugin-internal/src/test-setup-native.cjs'),
      require.resolve('../support/vite-plugin-internal/src/test-setup-native.ts'),
    ],
    include: ['src/__tests__/**/*.native.test.tsx'],
  },
})
