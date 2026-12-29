import { createRequire } from 'node:module'
import { configDefaults, defineConfig } from 'vitest/config'

// Keep the upstream *-test module names while running them alongside local Vitest cases.
const require = createRequire(import.meta.url)
const upstream = [
  require.resolve('@thestralui/web/rendering/dom/StyleSheet/__tests__/compiler-createReactDOMStyle-test'),
  require.resolve('@thestralui/web/rendering/dom/StyleSheet/__tests__/compiler-test'),
  require.resolve('@thestralui/web/rendering/dom/StyleSheet/__tests__/dom-createOrderedCSSStyleSheet-test'),
  require.resolve('@thestralui/web/rendering/dom/StyleSheet/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/StyleSheet/__tests__/preprocess-test'),
  require.resolve('@thestralui/web/rendering/dom/StyleSheet/__tests__/validate-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/AccessibilityUtil/__tests__/propsToAccessibilityComponent-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/AccessibilityUtil/__tests__/propsToAriaRole-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/ImageLoader/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/Platform/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/UIManager/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/createDOMProps/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/createEventHandle/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/mergeRefs/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/modality/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/multiplyStyleLengthValue/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/processColor/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/useEvent/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/useHover/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/useMergeRefs/__tests__/index-test'),
  require.resolve('@thestralui/web/rendering/dom/modules/useStable/__tests__/index-test'),
]

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: [...configDefaults.include, ...upstream],
  },
})
