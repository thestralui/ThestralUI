import { createRequire } from 'node:module'
import { configDefaults, defineConfig } from 'vitest/config'

// Keep the upstream *-test module names while running them alongside local Vitest cases.
const require = createRequire(import.meta.url)
const upstream = [
  require.resolve('./src/StyleSheet/__tests__/compiler-createReactDOMStyle-test.tsx'),
  require.resolve('./src/StyleSheet/__tests__/compiler-test.tsx'),
  require.resolve('./src/StyleSheet/__tests__/dom-createOrderedCSSStyleSheet-test.tsx'),
  require.resolve('./src/StyleSheet/__tests__/index-test.tsx'),
  require.resolve('./src/StyleSheet/__tests__/preprocess-test.tsx'),
  require.resolve('./src/StyleSheet/__tests__/validate-test.tsx'),
  require.resolve('./src/modules/AccessibilityUtil/__tests__/propsToAccessibilityComponent-test.tsx'),
  require.resolve('./src/modules/AccessibilityUtil/__tests__/propsToAriaRole-test.tsx'),
  require.resolve('./src/modules/ImageLoader/__tests__/index-test.tsx'),
  require.resolve('./src/modules/Platform/__tests__/index-test.tsx'),
  require.resolve('./src/modules/UIManager/__tests__/index-test.tsx'),
  require.resolve('./src/modules/createDOMProps/__tests__/index-test.tsx'),
  require.resolve('./src/modules/createEventHandle/__tests__/index-test.tsx'),
  require.resolve('./src/modules/mergeRefs/__tests__/index-test.tsx'),
  require.resolve('./src/modules/modality/__tests__/index-test.tsx'),
  require.resolve('./src/modules/multiplyStyleLengthValue/__tests__/index-test.tsx'),
  require.resolve('./src/modules/processColor/__tests__/index-test.tsx'),
  require.resolve('./src/modules/useEvent/__tests__/index-test.tsx'),
  require.resolve('./src/modules/useHover/__tests__/index-test.tsx'),
  require.resolve('./src/modules/useMergeRefs/__tests__/index-test.tsx'),
  require.resolve('./src/modules/useStable/__tests__/index-test.tsx'),
]

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: [...configDefaults.include, ...upstream],
  },
})
