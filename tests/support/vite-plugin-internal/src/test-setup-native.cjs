// Setup for native tests - alias react-native to fake-react-native at runtime

delete process.env.IS_STATIC

const Module = require('module')
const { existsSync } = require('node:fs')
const originalRequire = Module.prototype.require
const React = require('react')
const usePressability = require('@thestralui/test-native/pressability')
const SafeAreaInsetsContext = React.createContext(null)
const defaultInsets = { top: 0, right: 0, bottom: 0, left: 0 }
const defaultFrame = { x: 0, y: 0, width: 0, height: 0 }
const safeAreaContextMock = {
  SafeAreaInsetsContext,
  SafeAreaFrameContext: React.createContext(null),
  SafeAreaProvider: ({ children }) => children,
  SafeAreaView: ({ children }) => children,
  useSafeAreaInsets: () => React.useContext(SafeAreaInsetsContext) ?? defaultInsets,
  useSafeAreaFrame: () =>
    React.useContext(safeAreaContextMock.SafeAreaFrameContext) ?? defaultFrame,
  initialWindowMetrics: {
    insets: defaultInsets,
    frame: defaultFrame,
  },
}

Module.prototype.require = function (id) {
  // createRequire bypasses Vite's native conditions. Select the matching
  // CommonJS sibling for workspace entries, including their nested imports.
  if (id.startsWith('./') || id.startsWith('../')) {
    if (id.endsWith('.native.js') && this.filename?.includes('/dist/cjs/')) {
      return originalRequire.call(this, id.replace(/\.js$/, '.cjs'))
    }
  } else if (
    process.env.IS_STATIC !== 'is_static' &&
    (id === 'thestralui' || id.startsWith('thestralui/') || id.startsWith('@thestralui/'))
  ) {
    const localRequire = Module.createRequire(this.filename)
    // A native-only entry has no default Node target. Use the declared
    // CommonJS branch before asking Node for a platform-neutral sibling.
    if (id.endsWith('.native')) {
      const parts = id.split('/')
      const name = parts.splice(0, id.startsWith('@') ? 2 : 1).join('/')
      const manifest = localRequire.resolve(name + '/package.json')
      const route = localRequire(manifest).exports?.['./' + parts.join('/')]
      const target = route?.['react-native']?.require
      if (target) return Module.createRequire(manifest)(target)
    }
    const file = localRequire.resolve(id)
    if (file.includes('/dist/cjs/') && file.endsWith('.cjs')) {
      const native = file.replace(/\.cjs$/, '.native.cjs')
      if (existsSync(native)) return originalRequire.call(this, native)
    }
  }
  if (
    id === 'react-native-safe-area-context' ||
    id.startsWith('react-native-safe-area-context/')
  ) {
    return safeAreaContextMock
  }
  if (id === 'react-native/Libraries/Utilities/codegenNativeComponent') {
    return () => 'NativeComponent'
  }
  // handle specific react-native subpaths that need special mocking
  if (id === 'react-native/Libraries/Pressability/usePressability') {
    return { __esModule: true, default: usePressability }
  }
  // redirect all other react-native requires to fake-react-native
  if (id === 'react-native' || id.startsWith('react-native/')) {
    return originalRequire.call(this, '@thestralui/test-native')
  }
  return originalRequire.apply(this, arguments)
}

// configure @testing-library/react-native host component names
// this is required for v12+ since it can't auto-detect in non-RN environments
try {
  const { configure } = require('@testing-library/react-native')
  configure({
    // map to the host component names used by fake-react-native / react-test-renderer
    hostComponentNames: {
      text: 'Text',
      textInput: 'TextInput',
      image: 'Image',
      switch: 'Switch',
      scrollView: 'ScrollView',
      modal: 'Modal',
    },
  })
} catch {
  // @testing-library/react-native may not be installed in all test packages
}

// Component renderers use host names in place of Fabric. A test can replace
// the entire registry before importing an entry to model an unlinked binary.
if (process.cwd().endsWith('/tests/components')) {
  const modules = {
    ThestralComponents: {},
    ThestralMaterial: {},
    ThestralMaterialControls: {},
    ThestralGlass: { liquidGlassActive: false },
    ExpoGlassEffect: {},
    ThestralAppearance: {},
    ThestralPresentation: {},
    ThestralInteraction: {},
    ThestralPlaces: {},
    ThestralNavigationTypography: {},
  }
  globalThis.expo = {
    modules: {
      ...modules,
      ThestralWebView: {},
      ThestralBehaviours: {},
      ThestralChart: {},
    },
  }
  const path = require.resolve('expo-modules-core')
  const bridge = new Module(path)
  bridge.exports = { requireNativeViewManager: (module, view) => view ?? module }
  require.cache[path] = bridge
}
