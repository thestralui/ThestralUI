/**
 * @thestralui/native
 *
 * Native setup modules for ThestralUI. Import these at the top of your app entry point.
 *
 * @example
 * ```tsx
 * // In your app entry (index.js or App.tsx)
 * import '@thestralui/native/setup-teleport'
 * import '@thestralui/native/setup-gesture-handler'
 * import '@thestralui/native/setup-worklets'
 * import '@thestralui/native/setup-safe-area'
 * import '@thestralui/native/setup-keyboard-controller'
 *
 * // Then use ThestralUI components normally
 * // Sheet will automatically use native gestures when available
 * ```
 */

// types
export type {
  NativePortalState,
  GestureState,
  WorkletsState,
  SafeAreaState,
  SafeAreaInsets,
  SafeAreaFrame,
  SafeAreaMetrics,
  BurntState,
  NativePortalProps,
  NativePortalHostProps,
  NativePortalProviderProps,
} from './types'
export type { NativeMenuAdapter, NativeMenuModule } from './nativeMenuState'

// portal
export { getPortal } from './portalState'
export type { PortalAccessor } from './portalState'

// gesture handler
export { getGestureHandler } from './gestureState'
export {
  claimExternalPressOwnership as unstable_claimExternalPressOwnership,
  hasExternalPressOwnership as unstable_hasExternalPressOwnership,
  releaseExternalPressOwnership as unstable_releaseExternalPressOwnership,
} from './gestureState'
export type {
  ExternalPressOwnershipToken,
  GestureHandlerAccessor,
  PressGestureConfig,
} from './gestureState'
// NOTE: setupGestureHandler is exported from setup-gesture-handler.ts entry point,
// not here, to avoid bundler pulling in RNGH require during tree-shaking
export type { GestureHandlerConfig } from './setup-gesture-handler'

// worklets
export { getWorklets } from './workletsState'
export type { WorkletsAccessor } from './workletsState'

// safe area
export { getSafeArea, hasSafeAreaSetup } from './safeAreaState'
export type { SafeAreaAccessor } from './safeAreaState'

// keyboard controller state exports (safe - no side effects)
export {
  isKeyboardControllerEnabled,
  getKeyboardControllerState,
  setKeyboardControllerState,
} from './keyboardControllerState'
export type { KeyboardControllerState } from './keyboardControllerState'

// native menus
export {
  getNativeMenuAdapter,
  registerNativeMenuAdapter,
  usesNativeMenus,
  requireNativeMenu,
} from './nativeMenuState'
export { createExpoUIMenuAdapter } from './expoUIMenuAdapter'
export type { ExpoUIMenuAdapterOptions } from './expoUIMenuAdapter'
export { NativeMenuContext } from './nativeMenuContext'

// burnt (native toasts)
export { getBurnt } from './burntState'
export type { BurntAccessor } from './burntState'

// components
export { NativePortal, NativePortalHost, NativePortalProvider } from './components'

export { controlHost } from './controlHost'
export { nativeControlView } from './nativeControlView'
export { controlText } from './controlText'
export { loadGlassModules } from './loadGlassModules'

export { PressBoundary } from './PressBoundary'
