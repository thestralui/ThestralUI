import { bindShadow } from '@thestralui/ui/styling/expandStyles'
import { normalizeShadow } from '@thestralui/native/styling/normalizeShadow'
import { bindControlInputHost } from '@thestralui/ui/styling/controlInput'
import * as ControlInputHost from './styling/controlInput.native'
import { bindSystemLabelHost } from '@thestralui/ui/styling/systemLabel'
import * as SystemLabelHost from './styling/systemLabel.native'
import { bindSystemComponentsHost } from '@thestralui/ui/styling/systemComponents'
import * as SystemComponentsHost from './styling/systemComponents.native'
import { bindAndroidMediaSizeHost } from '@thestralui/ui/styling/androidMediaSize'
import * as AndroidMediaSizeHost from '@thestralui/native/rendering/androidMediaSize'
import { bindUseHighContrastHost } from '@thestralui/ui/styling/theme/useHighContrast'
import * as UseHighContrastHost from './styling/hooks/useHighContrast.native'
import { installNativeHosts } from './host-factories.native'
import { bindSwipe } from '@thestralui/ui/runtime/ports/swipe'
import * as swipeHost from '@thestralui/gesture-handler/swipe'
import { bindDetector } from '@thestralui/ui/runtime/ports/detector'
import * as detectorHost from '@thestralui/gesture-handler/detector'
import { bindListener } from '@thestralui/ui/runtime/ports/listener'
import * as listenerHost from '@thestralui/safe-area-context/listener'
import { bindContexts } from '@thestralui/ui/styling/ports/contexts'
import * as contextsHost from '@thestralui/safe-area-context/contexts'
import { bindAlerts } from '@thestralui/ui/runtime/ports/alerts'
import * as alertsHost from '@thestralui/native/system-ui/alerts'
import { bindAnnouncements } from '@thestralui/ui/runtime/ports/announcements'
import * as announcementsHost from '@thestralui/native/device/announcements'
import { bindBehaviorsPositioningMiddlewareNative } from '@thestralui/ui/behaviors/positioning/middleware'
import * as overlayNativeHost from '@thestralui/floating-ui/overlay.native'
import { bindBlurNative } from '@thestralui/ui/runtime/ports/blur.native'
import * as blurNativeHost from '@thestralui/expo-blur/blur.native'
import { bindControlLabels } from '@thestralui/ui/runtime/ports/control-labels'
import * as controlLabelsHost from '@thestralui/native/rendering/control-labels'
import { bindDeviceClipboard } from '@thestralui/ui/runtime/ports/device-clipboard'
import * as clipboardHost from '@thestralui/native/device/clipboard'
import { bindDeviceDocument } from '@thestralui/ui/runtime/ports/device-document'
import * as documentHost from '@thestralui/native/rendering/document'
import { bindDeviceKeyboardLayout } from '@thestralui/ui/runtime/ports/device-keyboard-layout'
import * as keyboardLayoutHost from '@thestralui/native/rendering/keyboard-layout'
import { bindFormSheetNative } from '@thestralui/ui/runtime/ports/form-sheet.native'
import * as formSheetNativeHost from '@thestralui/react-native-screens/form-sheet.native'
import { bindHaptics } from '@thestralui/ui/runtime/ports/haptics'
import * as hapticsHost from '@thestralui/native/device/haptics'
import { bindImageSources } from '@thestralui/ui/runtime/ports/image-sources'
import * as imageSourcesHost from '@thestralui/native/rendering/image-sources'
import { bindLinks } from '@thestralui/ui/runtime/ports/links'
import * as linksHost from '@thestralui/native/device/links'
import { bindMapGestures } from '@thestralui/ui/runtime/ports/map-gestures'
import * as mapGesturesHost from '@thestralui/native/input/map-gestures'
import { bindMaterialSurface } from '@thestralui/ui/runtime/ports/material-surface'
import * as materialSurfaceHost from '@thestralui/native/styling/material-surface'
import { bindMenuNative } from '@thestralui/ui/runtime/ports/menu'
import * as menuItemsHost from '@thestralui/native/system-ui/menu-items'
import * as menuRequestsHost from '@thestralui/native/system-ui/menu-requests'
import { bindNavigation } from '@thestralui/ui/runtime/ports/navigation'
import * as navigationHost from '@thestralui/native/system-ui/navigation'
import { bindPresentations } from '@thestralui/ui/runtime/ports/presentations'
import * as presentationsHost from '@thestralui/native/system-ui/presentations'
import { bindReaderFocus } from '@thestralui/ui/runtime/ports/reader-focus'
import * as readerFocusHost from '@thestralui/native/overlay/reader-focus'
import { bindRefreshControl } from '@thestralui/ui/runtime/ports/refresh-control'
import * as refreshControlHost from '@thestralui/native/rendering/refresh-control'
import { bindRestoration } from '@thestralui/ui/runtime/ports/restoration'
import * as restorationHost from '@thestralui/native/system-ui/restoration'
import { bindScrollFocus } from '@thestralui/ui/runtime/ports/scroll-focus'
import * as scrollFocusHost from '@thestralui/native/overlay/scroll-focus'
import { bindScrollRegion } from '@thestralui/ui/runtime/ports/scroll-region'
import * as scrollRegionHost from '@thestralui/native/rendering/scroll-region'
import { bindShareImagesAndroid } from '@thestralui/ui/runtime/ports/share-images.android'
import * as shareImagesHost from '@thestralui/native/device/share-images'
import { bindSheetKeyboard } from '@thestralui/ui/runtime/ports/sheet-keyboard'
import * as sheetKeyboardHost from '@thestralui/native/environment/sheet-keyboard'
import { bindSheetNative } from '@thestralui/ui/runtime/ports/sheet'
import * as sheetHost from '@thestralui/gesture-handler/sheet'
import { bindSheetWindow } from '@thestralui/ui/runtime/ports/sheet-window'
import * as sheetWindowHost from '@thestralui/native/system-ui/sheet-window'
import { bindStackTheme } from '@thestralui/ui/runtime/ports/stack-theme'
import * as stackThemeHost from '@thestralui/native/styling/stack-theme'
import { bindSymbol } from '@thestralui/ui/runtime/ports/symbol'
import * as symbolHost from '@thestralui/native/system-ui/symbol'
import { bindSystemColors } from '@thestralui/ui/runtime/ports/system-colors'
import * as systemColorsHost from '@thestralui/native/styling/system-colors'
import { bindTabBounds } from '@thestralui/ui/runtime/ports/tab-bounds'
import * as tabBoundsHost from '@thestralui/native/rendering/tab-bounds'
import { bindTextFeatures } from '@thestralui/ui/runtime/ports/text-features'
import * as textFeaturesHost from '@thestralui/native/system-ui/text-features'
import { bindTextInput } from '@thestralui/ui/runtime/ports/text-input'
import * as textInputHost from '@thestralui/native/rendering/text-input'
import { bindTextLayout } from '@thestralui/ui/runtime/ports/text-layout'
import * as textLayoutHost from '@thestralui/native/rendering/text-layout'
import { bindTextMetrics } from '@thestralui/ui/runtime/ports/text-metrics'
import * as textMetricsHost from '@thestralui/native/styling/text-metrics'
import { bindToastInsets } from '@thestralui/ui/runtime/ports/toast-insets'
import * as toastInsetsHost from '@thestralui/native/environment/toast-insets'
import { bindToasts } from '@thestralui/ui/runtime/ports/toasts'
import * as toastsHost from '@thestralui/native/system-ui/toasts'
import { bindUndoHistory } from '@thestralui/ui/runtime/ports/undo-history'
import * as undoHistoryHost from '@thestralui/native/device/undo-history'

export function installHostBindings() {
  bindShadow(normalizeShadow)
  installNativeHosts()
  bindControlInputHost(ControlInputHost as Parameters<typeof bindControlInputHost>[0])
  bindSystemLabelHost(SystemLabelHost as Parameters<typeof bindSystemLabelHost>[0])
  bindSystemComponentsHost(
    SystemComponentsHost as Parameters<typeof bindSystemComponentsHost>[0]
  )
  bindAndroidMediaSizeHost(
    AndroidMediaSizeHost as Parameters<typeof bindAndroidMediaSizeHost>[0]
  )
  bindUseHighContrastHost(
    UseHighContrastHost as Parameters<typeof bindUseHighContrastHost>[0]
  )

  bindAlerts({ presentAlert: alertsHost.presentAlert })
  bindAnnouncements({ announce: announcementsHost.announce })
  bindBehaviorsPositioningMiddlewareNative({
    overlayMiddleware: overlayNativeHost.overlayMiddleware,
  } as Parameters<typeof bindBehaviorsPositioningMiddlewareNative>[0])
  bindBlurNative({ loadBlur: blurNativeHost.loadBlur })
  bindControlLabels({ controlLabels: controlLabelsHost.controlLabels })
  bindDeviceClipboard({ copySelection: clipboardHost.copySelection })
  bindDeviceDocument({ renderDocument: documentHost.renderDocument })
  bindDeviceKeyboardLayout({
    measureKeyboardInset: keyboardLayoutHost.measureKeyboardInset,
  })
  bindFormSheetNative({ loadFormSheet: formSheetNativeHost.loadFormSheet })
  bindHaptics({ performHaptic: hapticsHost.performHaptic })
  bindImageSources({ resolveNativeSourceSet: imageSourcesHost.resolveNativeSourceSet })
  bindLinks({ openLink: linksHost.openLink })
  bindMapGestures({ mapGestures: mapGesturesHost.mapGestures })
  bindMaterialSurface({ surfaceFills: materialSurfaceHost.surfaceFills })
  bindMenuNative({
    encodeMenuItems: menuItemsHost.encodeMenuItems,
    resolveMenuRequest: menuRequestsHost.resolveMenuRequest,
    prepareMenuReturn: menuRequestsHost.prepareMenuReturn,
  })
  bindNavigation({
    createNavigationPrimitives: navigationHost.createNavigationPrimitives,
    dismissSearchKeyboard: navigationHost.dismissSearchKeyboard,
    measurePane: navigationHost.measurePane,
    measureGroup: navigationHost.measureGroup,
  })
  bindPresentations({ windowAlert: presentationsHost.windowAlert })
  bindReaderFocus({ requestReaderFocus: readerFocusHost.requestReaderFocus })
  bindRefreshControl({ NativeRefreshControl: refreshControlHost.NativeRefreshControl })
  bindRestoration({
    readSheetSnapshot: restorationHost.readSheetSnapshot,
    openSheetSnapshot: restorationHost.openSheetSnapshot,
  })
  bindScrollFocus({ scrollFocus: scrollFocusHost.scrollFocus })
  bindScrollRegion({ scrollRegion: scrollRegionHost.scrollRegion })
  bindShareImagesAndroid({ shareImages: shareImagesHost.shareImages })
  bindSheetKeyboard({ createSheetKeyboard: sheetKeyboardHost.createSheetKeyboard })
  bindSheetNative({ useIdlePan: sheetHost.useIdlePan, sheetPan: sheetHost.sheetPan })
  bindSheetWindow({ sheetWindow: sheetWindowHost.sheetWindow })
  bindStackTheme({ stackTheme: stackThemeHost.stackTheme })
  bindSymbol({ renderSystemSymbol: symbolHost.renderSystemSymbol })
  bindSystemColors({ systemColors: systemColorsHost.systemColors })
  bindTabBounds({ nativeTabBounds: tabBoundsHost.nativeTabBounds })
  bindTextFeatures({ hasTextFeature: textFeaturesHost.hasTextFeature })
  bindTextInput({
    autofillField: textInputHost.autofillField,
    contentTypes: textInputHost.contentTypes,
    editHandlers: textInputHost.editHandlers,
    editorConfiguration: textInputHost.editorConfiguration,
  })
  bindTextLayout({ renderedText: textLayoutHost.renderedText })
  bindTextMetrics({
    createMaterialTextMetrics: textMetricsHost.createMaterialTextMetrics,
  })
  bindToastInsets({ measureToastInset: toastInsetsHost.measureToastInset })
  bindToasts({
    materialToast: toastsHost.materialToast,
    actionToast: toastsHost.actionToast,
  })
  bindUndoHistory({ nativeHistory: undoHistoryHost.nativeHistory })
  bindContexts(contextsHost.loadContexts() as Parameters<typeof bindContexts>[0])
  bindListener({ getListener: listenerHost.getListener })
  bindDetector({ wrapGesture: detectorHost.wrapGesture })
  bindSwipe({ swipeGesture: swipeHost.swipeGesture })
}
