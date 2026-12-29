import { createRequire } from 'node:module'
import { configDefaults, defineConfig } from 'vitest/config'

// Keep the upstream *-test module names while running them alongside local Vitest cases.
const require = createRequire(import.meta.url)
const upstream = [
  require.resolve('./src/rendering/dom/StyleSheet/__tests__/compiler-createReactDOMStyle-test.tsx'),
  require.resolve('./src/rendering/dom/StyleSheet/__tests__/compiler-test.tsx'),
  require.resolve('./src/rendering/dom/StyleSheet/__tests__/dom-createOrderedCSSStyleSheet-test.tsx'),
  require.resolve('./src/rendering/dom/StyleSheet/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/StyleSheet/__tests__/preprocess-test.tsx'),
  require.resolve('./src/rendering/dom/StyleSheet/__tests__/validate-test.tsx'),
  require.resolve('./src/rendering/dom/modules/AccessibilityUtil/__tests__/propsToAccessibilityComponent-test.tsx'),
  require.resolve('./src/rendering/dom/modules/AccessibilityUtil/__tests__/propsToAriaRole-test.tsx'),
  require.resolve('./src/rendering/dom/modules/ImageLoader/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/Platform/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/UIManager/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/createDOMProps/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/createEventHandle/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/mergeRefs/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/modality/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/multiplyStyleLengthValue/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/processColor/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/useEvent/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/useHover/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/useMergeRefs/__tests__/index-test.tsx'),
  require.resolve('./src/rendering/dom/modules/useStable/__tests__/index-test.tsx'),
]

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: [...configDefaults.include, ...upstream],
  },
})
