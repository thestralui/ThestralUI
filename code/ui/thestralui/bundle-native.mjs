#!/usr/bin/env node

import { bundleNative } from '@thestralui/native-bundle'

// The app supplies the device hosts used by Glass and Sheet.
const external = [
  // Consumers may import a provider from this bundle and a child directly
  // from its workspace package. Both must resolve the same context owners.
  /^@thestralui\/(core|web|portal|z-index-stack)(?:\/|$)/,
  '@thestralui/native-registry',
  'expo-modules-core',
  'expo-glass-effect',
  'expo-blur',
  'react-native-screens/experimental',
]

// Bundle for production (native.cjs)
await bundleNative({
  entry: 'src/index.ts',
  external,
  minify: true,
  outDir: 'dist',
  fileName: 'native.cjs',
})

// Bundle for tests (test.cjs)
await bundleNative({
  entry: 'src/index.ts',
  external,
  minify: true,
  outDir: 'dist',
  fileName: 'test.cjs',
  define: {
    'process.env.NODE_ENV': JSON.stringify('test'),
  },
})
