import { fileURLToPath } from 'node:url'
import { bundleNative, type BundleOptions } from '@thestralui/build-native'

const cwd = fileURLToPath(new URL('../../packages/thestralui/', import.meta.url))
const shared = [
  /^@thestralui\/nitro-style-engine(?:\/|$)/,
  // System editors must use the renderer’s input registry from the app.
  /^react-native\/react-private-interface$/,
  // The app supplies these device hosts. Neither CJS build owns React.
  /^(?:expo|expo-[^/]+|@expo\/ui|burnt|zeego|react-native-[^/]+)(?:\/|$)/,
]

const targets = {
  styling: {
    entry: 'src/entries/styling.tsx',
    fileName: 'styling.native.cjs',
    external: shared,
  },
  umbrella: {
    entry: 'src/entries/native.ts',
    fileName: 'native.cjs',
    minify: true,
    external: [
      ...shared,
      /^@thestralui\/(?:core|web|nitro-style-engine|expo-ui)(?:\/|$)/,
    ],
  },
} satisfies Record<string, BundleOptions>

for (const [target, recipe] of Object.entries(targets)) {
  await bundleNative({ cwd, ...recipe })
  const styling = target === 'styling'
  await bundleNative({
    cwd,
    ...recipe,
    // Test renderers mix the bundle with individual components. Keep the
    // context and host owners in the same module for both import paths.
    external: styling
      ? recipe.external
      : [
          ...recipe.external,
          /^@thestralui\/ui\/runtime\/ports\//,
          /^@thestralui\/ui\/(?:components\/provider|runtime\/runtime|styling\/theme\/useThemeState|behaviors\/layering\/portal\/PortalRegistry)$/,
        ],
    outDir: '../../tests/support/fake-react-native/dist',
    fileName: styling ? 'styling.cjs' : 'entry.cjs',
    isTest: styling,
    minify: true,
    define: {
      // Styling tests switch between test and development for diagnostics.
      'process.env.NODE_ENV': styling ? 'globalThis.process.env.NODE_ENV' : '"test"',
    },
  })
}
