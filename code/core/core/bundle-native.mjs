#!/usr/bin/env node

import { fileURLToPath } from 'node:url'
import { bundleNative } from '@thestralui/native-bundle'

// Bundle for production (native.cjs)
await bundleNative({
  entry: 'src/index.tsx',
  external: ['expo-modules-core'],
  outDir: 'dist',
  fileName: 'native.cjs',
})

// Bundle for tests (test.native.cjs)
// Externalizes react-native so it can be mocked at runtime by vitest-react-native
await bundleNative({
  entry: 'src/index.tsx',
  external: ['expo-modules-core'],
  outDir: 'dist',
  fileName: 'test.native.cjs',
  isTest: true,
  minify: true,
  // Compile the published web sources once, including /internal-runtime, so both
  // entry points share state and avoid a second layer of transpilation helpers.
  alias: [
    {
      find: '@thestralui/web',
      replacement: fileURLToPath(
        new URL('./src', import.meta.resolve('@thestralui/web/package.json'))
      ),
    },
  ],
  define: {
    // tests exercise test-only paths and temporarily switch to development
    // to assert diagnostics, so preserve the runtime environment in this artifact
    'process.env.NODE_ENV': 'globalThis.process.env.NODE_ENV',
  },
})
