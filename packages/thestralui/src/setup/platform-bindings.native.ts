import { bindConventions } from '@thestralui/ui/runtime/ports/conventions'
import * as conventionsHost from '@thestralui/zeego/conventions'
import { bindIndicatorHost } from '@thestralui/ui/runtime/ports/indicator'
import * as indicatorHost from '@thestralui/burnt/indicator'
import { bindStylingPortsGlassModules } from '@thestralui/ui/styling/ports/glass-modules'
import * as nativeModulesHost from './glass/nativeModules'
import { bindStylingPortsNativeControls } from '@thestralui/ui/styling/ports/native-controls'
import * as NativeindexHost from './native/index'
import { bindNavigationHint } from '@thestralui/ui/runtime/ports/navigation'
import { navigationHintColor } from '@thestralui/native/styling/navigation-color'
import { bindDialogBack } from '@thestralui/ui/components/overlays/dialog/use-dialog-back'
import { useDialogBack } from '@thestralui/native/input/back'
import { bindBackHandler } from '@thestralui/ui/runtime/overlay/dismissal'
import { subscribeBack } from '@thestralui/native/input/dismissal'
import { nativeHost as ReactNative } from '@thestralui/native/rendering/primitives.native'
import { bindSliderResponder } from '@thestralui/ui/components/forms/slider/slider-responder.native'
import { SliderResponder } from '@thestralui/native/input/slider'
import { bindTabPress } from '@thestralui/ui/runtime/ports/tab-press'
import * as tabPress from '@thestralui/web/overlay/tab-press'
import { bindClipboard } from '@thestralui/ui/runtime/ports/clipboard'
import * as copySelectionNativeHost from '@thestralui/ui/components/overlays/menu/copy-selection.native'
import { bindEventHandling } from '@thestralui/ui/runtime/ports/eventHandling'
import * as eventHandlingNativeHost from './styling/eventHandling.native'
import { bindMatchMedia } from '@thestralui/ui/runtime/ports/matchMedia'
import * as matchMediaNativeHost from './styling/helpers/matchMedia.native'
import { bindNavigationShortcut } from '@thestralui/ui/runtime/ports/navigation-shortcut'
import * as navigationShortcutNativeHost from '@thestralui/native/input/navigation-shortcut.native'
import { bindNotifications } from '@thestralui/ui/runtime/ports/notifications'
import * as createNativeToastNativeHost from '@thestralui/ui/components/overlays/toast/create-native-toast.native'
import { bindObserveLargeText } from '@thestralui/ui/runtime/ports/observeLargeText'
import * as observeLargeTextHost from '@thestralui/native/environment/observe-large-text'
import { bindPointerEvents } from '@thestralui/ui/runtime/ports/pointerEvents'
import * as pointerEventsNativeHost from './styling/helpers/pointerEvents.native'
import { bindResolveSafeArea } from '@thestralui/ui/runtime/ports/resolveSafeArea'
import * as resolveSafeAreaNativeHost from './styling/helpers/resolveSafeArea.native'
import { bindResolveSafeAreaVariable } from '@thestralui/ui/runtime/ports/resolveSafeAreaVariable'
import * as resolveSafeAreaVariableNativeHost from './styling/helpers/resolveSafeAreaVariable.native'
import { bindRuntimeHookPortsPlatform } from '@thestralui/ui/runtime/hook-ports'
import * as viewportHost from '@thestralui/native/environment/viewport'
import * as keyboardFrameNativeHost from './styling/keyboard-frame.native'
import * as keyboardFrameHost from '@thestralui/ui/hooks/use-keyboard-visible/keyboard-frame'
import { bindRuntimeOverlayCommit } from '@thestralui/ui/runtime/overlay/commit'
import * as commitHost from '@thestralui/ui/behaviors/positioning/commit'
import { bindRuntimeOverlayRegistry } from '@thestralui/ui/runtime/overlay/registry'
import * as registerFocusableNativeHost from './behaviors/focusable/registerFocusable.native'
import { bindSheetRows } from '@thestralui/ui/runtime/ports/sheet-rows'
import * as sheetRowsHost from '@thestralui/native/rendering/sheet-rows'
import { bindThemeDebug } from '@thestralui/ui/runtime/ports/ThemeDebug'
import * as themeDebugNativeHost from './styling/views/ThemeDebug.native'
import { bindVector } from '@thestralui/ui/runtime/ports/vector'
import * as indexNativeHost from '@thestralui/react-native-svg/index.native'

export function installPlatformBindings() {
  bindConventions({
    menuConventions: conventionsHost.menuConventions,
    usesSystemMenuView: conventionsHost.usesSystemMenuView,
  })
  bindIndicatorHost({
    showIndicator: indicatorHost.showIndicator,
    bindIndicator: indicatorHost.bindIndicator,
  })
  bindStylingPortsGlassModules({ loadGlassModules: nativeModulesHost.loadGlassModules })
  bindStylingPortsNativeControls({
    controlHost: NativeindexHost.controlHost,
    nativeControlView: NativeindexHost.nativeControlView,
    controlText: NativeindexHost.controlText,
    getNativeMenuAdapter: NativeindexHost.getNativeMenuAdapter,
    requireNativeMenu: NativeindexHost.requireNativeMenu,
    usesNativeMenus: NativeindexHost.usesNativeMenus,
    createExpoUIMenuAdapter: NativeindexHost.createExpoUIMenuAdapter,
    PressBoundary: NativeindexHost.PressBoundary,
    unstable_claimExternalPressOwnership:
      NativeindexHost.unstable_claimExternalPressOwnership,
    unstable_releaseExternalPressOwnership:
      NativeindexHost.unstable_releaseExternalPressOwnership,
    NativePortalHost: NativeindexHost.NativePortalHost,
    getGestureHandler: NativeindexHost.getGestureHandler,
    getBurnt: NativeindexHost.getBurnt,
    getSafeArea: NativeindexHost.getSafeArea,
    getPortal: NativeindexHost.getPortal,
  })
  bindNavigationHint(navigationHintColor)
  bindDialogBack(useDialogBack)
  bindBackHandler((listener) => subscribeBack(ReactNative, listener))
  bindSliderResponder(SliderResponder)
  bindTabPress(tabPress)
  bindClipboard({ copySelection: copySelectionNativeHost.copySelection })
  bindEventHandling({
    getWebEvents: eventHandlingNativeHost.getWebEvents,
    useEvents: eventHandlingNativeHost.useEvents,
    wrapWithGestureDetector: eventHandlingNativeHost.wrapWithGestureDetector,
  } as Parameters<typeof bindEventHandling>[0])
  bindMatchMedia({ matchMedia: matchMediaNativeHost.matchMedia })
  bindNavigationShortcut({
    listenForSearchShortcut: navigationShortcutNativeHost.listenForSearchShortcut,
  } as Parameters<typeof bindNavigationShortcut>[0])
  bindNotifications({
    createNativeToast: createNativeToastNativeHost.createNativeToast,
  })
  bindObserveLargeText({
    initialLargeText: observeLargeTextHost.initialLargeText,
    observeLargeText: observeLargeTextHost.observeLargeText,
  })
  bindPointerEvents({ usePointerEvents: pointerEventsNativeHost.usePointerEvents })
  bindResolveSafeArea({
    expandSafeAreaValue: resolveSafeAreaNativeHost.expandSafeAreaValue,
  })
  bindResolveSafeAreaVariable({
    resolveSafeAreaVariable: resolveSafeAreaVariableNativeHost.resolveSafeAreaVariable,
    subscribeToSafeArea: resolveSafeAreaVariableNativeHost.subscribeToSafeArea,
  })
  bindRuntimeHookPortsPlatform({
    getWindowSize: viewportHost.getWindowSize,
    subscribe: viewportHost.subscribe,
    useKeyboardFrame: keyboardFrameNativeHost.useKeyboardFrame,
    keyboardVisibility: keyboardFrameHost.keyboardVisibility,
  } as Parameters<typeof bindRuntimeHookPortsPlatform>[0])
  bindRuntimeOverlayCommit({ flushSync: commitHost.flushSync })
  bindRuntimeOverlayRegistry({
    registerFocusable: registerFocusableNativeHost.registerFocusable,
    focusFocusable: registerFocusableNativeHost.focusFocusable,
  })
  bindSheetRows({ observeSheetRows: sheetRowsHost.observeSheetRows })
  bindThemeDebug({ ThemeDebug: themeDebugNativeHost.ThemeDebug })
  bindVector({
    Svg: indexNativeHost.Svg,
    Circle: indexNativeHost.Circle,
    G: indexNativeHost.G,
    Line: indexNativeHost.Line,
    Polygon: indexNativeHost.Polygon,
    Polyline: indexNativeHost.Polyline,
    Rect: indexNativeHost.Rect,
    Text: indexNativeHost.Text,
    Path: indexNativeHost.Path,
  } as Parameters<typeof bindVector>[0])
}

export { requestNotificationPermission } from '@thestralui/ui/components/overlays/toast/create-native-toast.native'
