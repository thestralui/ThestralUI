import { bindClipboard } from '@thestralui/ui/runtime/ports/clipboard'
import * as clipboardHost from '@thestralui/web/device/clipboard'
import { bindEventHandling } from '@thestralui/ui/runtime/ports/eventHandling'
import * as eventHandlingHost from '@thestralui/web/input/eventHandling'
import { bindMatchMedia } from '@thestralui/ui/runtime/ports/matchMedia'
import * as matchMediaHost from '@thestralui/web/environment/matchMedia'
import { bindNavigationShortcut } from '@thestralui/ui/runtime/ports/navigation-shortcut'
import * as navigationShortcutHost from '@thestralui/web/input/navigation-shortcut'
import { bindNotifications } from '@thestralui/ui/runtime/ports/notifications'
import * as notificationsHost from '@thestralui/web/system-ui/notifications'
import { bindObserveLargeText } from '@thestralui/ui/runtime/ports/observeLargeText'
import * as observeLargeTextHost from '@thestralui/web/environment/observe-large-text'
import { bindPointerEvents } from '@thestralui/ui/runtime/ports/pointerEvents'
import * as pointerEventsHost from '@thestralui/web/input/pointerEvents'
import { bindResolveSafeArea } from '@thestralui/ui/runtime/ports/resolveSafeArea'
import * as resolveSafeAreaHost from '@thestralui/web/environment/resolveSafeArea'
import { bindResolveSafeAreaVariable } from '@thestralui/ui/runtime/ports/resolveSafeAreaVariable'
import * as resolveSafeAreaVariableHost from '@thestralui/web/environment/resolveSafeAreaVariable'
import { bindRuntimeHookPortsPlatform } from '@thestralui/ui/runtime/hook-ports'
import * as windowSizeHost from '@thestralui/web/environment/window-size'
import * as keyboardFrameHost from '@thestralui/web/environment/keyboard-frame'
import * as keyboardVisibleHost from '@thestralui/web/environment/keyboard-visible'
import { bindRuntimeOverlayCommit } from '@thestralui/ui/runtime/overlay/commit'
import * as flushSyncHost from '@thestralui/web/overlay/flushSync'
import { bindRuntimeOverlayRegistry } from '@thestralui/ui/runtime/overlay/registry'
import * as focusRegistryHost from '@thestralui/web/overlay/focus-registry'
import { bindServices } from '@thestralui/ui/runtime/ports/services'
import * as servicesHost from '@thestralui/web/device/services'
import { bindSheetRows } from '@thestralui/ui/runtime/ports/sheet-rows'
import * as sheetRowsHost from '@thestralui/web/rendering/sheet-rows'
import { bindThemeDebug } from '@thestralui/ui/runtime/ports/ThemeDebug'
import * as themeDebugHost from '@thestralui/web/styling/ThemeDebug'
import { bindVector } from '@thestralui/ui/runtime/ports/vector'
import * as vectorHost from '@thestralui/web/rendering/vector'

export function installPlatformBindings() {
  bindClipboard({ copySelection: clipboardHost.copySelection })
  bindEventHandling({
    getWebEvents: eventHandlingHost.getWebEvents,
    useEvents: eventHandlingHost.useEvents,
    wrapWithGestureDetector: eventHandlingHost.wrapWithGestureDetector,
  })
  bindMatchMedia({ matchMedia: matchMediaHost.matchMedia })
  bindNavigationShortcut({
    listenForSearchShortcut: navigationShortcutHost.listenForSearchShortcut,
  })
  bindNotifications({
    createNativeToast: notificationsHost.createNativeToast,
    requestNotificationPermission: notificationsHost.requestNotificationPermission,
  })
  bindObserveLargeText({
    initialLargeText: observeLargeTextHost.initialLargeText,
    observeLargeText: observeLargeTextHost.observeLargeText,
  })
  bindPointerEvents({ usePointerEvents: pointerEventsHost.usePointerEvents })
  bindResolveSafeArea({ expandSafeAreaValue: resolveSafeAreaHost.expandSafeAreaValue })
  bindResolveSafeAreaVariable({
    resolveSafeAreaVariable: resolveSafeAreaVariableHost.resolveSafeAreaVariable,
    subscribeToSafeArea: resolveSafeAreaVariableHost.subscribeToSafeArea,
  })
  bindRuntimeHookPortsPlatform({
    getWindowSize: windowSizeHost.getWindowSize,
    subscribe: windowSizeHost.subscribe,
    useKeyboardFrame: keyboardFrameHost.useKeyboardFrame,
    keyboardVisibility: keyboardVisibleHost.keyboardVisibility,
  })
  bindRuntimeOverlayCommit({ flushSync: flushSyncHost.flushSync })
  bindRuntimeOverlayRegistry({
    registerFocusable: focusRegistryHost.registerFocusable,
    focusFocusable: focusRegistryHost.focusFocusable,
  })
  bindServices({
    signInWithApple: servicesHost.signInWithApple,
    addWalletPass: servicesHost.addWalletPass,
    chooseLivePhoto: servicesHost.chooseLivePhoto,
    canMakeApplePayment: servicesHost.canMakeApplePayment,
    authorizeApplePayment: servicesHost.authorizeApplePayment,
  })
  bindSheetRows({ observeSheetRows: sheetRowsHost.observeSheetRows })
  bindThemeDebug({ ThemeDebug: themeDebugHost.ThemeDebug })
  bindVector({
    Svg: vectorHost.Svg,
    Circle: vectorHost.Circle,
    G: vectorHost.G,
    Line: vectorHost.Line,
    Polygon: vectorHost.Polygon,
    Polyline: vectorHost.Polyline,
    Rect: vectorHost.Rect,
    Text: vectorHost.Text,
    Path: vectorHost.Path,
  })
}
