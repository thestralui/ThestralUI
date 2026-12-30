import {
  createThestralUI,
  getNativeCapabilities,
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  shouldRenderNativePlatform,
  validateNativeControls,
} from 'thestralui/styling'
import { bindControlMode } from '@thestralui/ui/runtime/ports/control-mode'
import '@thestralui/private-ui/navigation-theme'
import * as native from 'react-native'
import { bindStylingPortsNativeHost } from '@thestralui/ui/styling/ports/native-host'
import { bindNavigation } from '@thestralui/ui/runtime/ports/navigation'
import { bindNavigationFocus } from '@thestralui/ui/runtime/ports/navigation-focus'
import { bindScrollFocus } from '@thestralui/ui/runtime/ports/scroll-focus'
import * as navigation from '@thestralui/native/system-ui/navigation'
import * as focus from '@thestralui/web/overlay/navigation-focus'
import { scrollFocus } from '@thestralui/native/overlay/scroll-focus'

// The controlled Platform mock deliberately mounts both kinds of host in
// every project. Install the additional host functions for those branches.
createThestralUI({ themes: { light: { color: 'black', background: 'white' } } })
bindControlMode({
  getNativeCapabilities,
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  shouldRenderNativePlatform,
  validateNativeControls,
} as Parameters<typeof bindControlMode>[0])
bindStylingPortsNativeHost({ ...native } as Parameters<
  typeof bindStylingPortsNativeHost
>[0])
bindNavigation(navigation)
bindNavigationFocus(focus)
bindScrollFocus({ scrollFocus })
