// Setup for native tests - alias react-native to fake-react-native at runtime

delete process.env.IS_STATIC

const Module = require('module')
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

// createRequire bypasses Vite. Carry its native conditions through the
// synchronous module load, while leaving require.resolve() free to select
// an explicit Node entry (including web font presets).
function resolveNative(id, context, next) {
  if (id === 'react-native') return next('@thestralui/test-native', context)
  if (id === 'thestralui' || id.startsWith('thestralui/')) {
    // Preserve a precompiled CommonJS bundle when the entry declares one.
    const entry = next(id, context)
    if (entry.url.endsWith('.cjs')) return entry
  } else if (
    !id.startsWith('@thestralui/') &&
    !id.startsWith('#runtime/') &&
    !id.startsWith('#assembly/')
  ) {
    return next(id, context)
  }
  return next(id, { ...context, conditions: ['react-native', ...context.conditions] })
}

let nativeLoad
Module.prototype.require = function (id) {
  if (
    !nativeLoad &&
    process.env.IS_STATIC !== 'is_static' &&
    (id === 'thestralui' || id.startsWith('thestralui/') || id.startsWith('@thestralui/'))
  ) {
    nativeLoad = Module.registerHooks({ resolve: resolveNative })
    try {
      return originalRequire.call(this, id)
    } finally {
      nativeLoad.deregister()
      nativeLoad = undefined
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
