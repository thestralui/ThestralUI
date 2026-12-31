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
// Keep the optional peer behind the thestralui/gesture-handler entry.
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
export { NativeMenuContext } from '@thestralui/ui/runtime/overlay/native-menu-context'

// burnt (native toasts)
export { getBurnt } from './burntState'
export type { BurntAccessor } from './burntState'

// components
export { NativePortal, NativePortalHost, NativePortalProvider } from './components'

export { controlHost } from './NativeLayer'
export { nativeControlView } from './nativeControlView'
export { controlText } from './control-text'
export { loadGlassModules } from './loadGlassModules'

export { PressBoundary } from './PressBoundary'
