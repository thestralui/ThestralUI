// types
export type {
  NativePortalState,
  GestureState,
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
export type { GestureHandlerConfig } from '../integrations/gesture-handler'

// safe area
export { getSafeArea, hasSafeAreaSetup } from './safeAreaState'
export type { SafeAreaAccessor } from './safeAreaState'

// native menus
export {
  getNativeMenuAdapter,
  registerNativeMenuAdapter,
  usesNativeMenus,
  requireNativeMenu,
} from './nativeMenuState'
export { createExpoUIMenuAdapter } from './expoUIMenuAdapter'
export type { ExpoUIMenuAdapterOptions } from './expoUIMenuAdapter'
export { NativeMenuContext } from '@thestralui/ui/components/overlays/menu/native-menu-context'

// burnt (native toasts)
export { getBurnt } from './burntState'
export type { BurntAccessor } from './burntState'

// components
export { NativePortal, NativePortalHost, NativePortalProvider } from './components'

export { controlHost } from './NativeLayer'
export { nativeControlView } from './nativeControlView'
export { controlText } from '@thestralui/native/system-ui/control-text'
export { loadGlassModules } from './loadGlassModules'

export { PressBoundary } from './PressBoundary'
