#!/usr/bin/env node

import { bundleNative } from '@thestralui/native-bundle'

// The app supplies the device hosts used by Glass and Sheet.
const external = [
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
