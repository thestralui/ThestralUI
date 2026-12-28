delete process.env.IS_STATIC

const Module = require('module')

const originalRequire = Module.prototype.require
const safeAreaContextMock = require('./tests/native-safe-area.cjs')
const nativePressability = require('@thestralui/fake-react-native/pressability')

Module.prototype.require = function (id) {
  if (
    id === 'react-native-safe-area-context' ||
    id.startsWith('react-native-safe-area-context/')
  ) {
    return safeAreaContextMock
  }
  if (id === 'react-native/Libraries/Utilities/codegenNativeComponent') {
    return () => 'NativeComponent'
  }
  if (id === 'react-native/Libraries/Pressability/usePressability') {
    return { __esModule: true, default: nativePressability }
  }
  if (id === 'react-native' || id.startsWith('react-native/')) {
    return originalRequire.call(this, '@thestralui/fake-react-native')
  }
  return originalRequire.apply(this, arguments)
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// Reanimated's test mock uses its JS module instead of native CSS registration.
globalThis.vi?.doMock(
  'react-native-reanimated/src/initializers.native.ts',
  () => import('react-native-reanimated/src/initializers.ts')
)
