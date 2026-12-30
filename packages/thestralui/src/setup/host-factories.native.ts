import { bindDeviceFrames } from '@thestralui/ui/runtime/ports/device-frames'
import * as framesHost from '@thestralui/native/environment/frames'
import { bindDeviceImageRequests } from '@thestralui/ui/runtime/ports/device-image-requests'
import * as imageRequestsHost from '@thestralui/native/rendering/image-requests'
import { bindImage } from '@thestralui/ui/runtime/ports/image'
import { bindDevicePreferences } from '@thestralui/ui/runtime/ports/device-preferences'
import * as preferencesHost from '@thestralui/native/environment/preferences'
import { bindDeviceServices } from '@thestralui/ui/runtime/ports/device-services'
import * as servicesHost from '@thestralui/native/device/services'
import { bindDeviceShare } from '@thestralui/ui/runtime/ports/device-share'
import * as shareHost from '@thestralui/native/device/share'
import { bindGradient } from '@thestralui/ui/runtime/ports/gradient'
import * as gradientHost from '@thestralui/native/rendering/gradient'
import * as imageHost from '@thestralui/native/rendering/image'
import { bindPresentationHosts } from '@thestralui/ui/runtime/ports/presentation-hosts'
import * as presentationHostsHost from '@thestralui/native/system-ui/presentation-hosts'
import { bindRuntimeOverlayPopupAnchor } from '@thestralui/ui/runtime/overlay/popup-anchor'
import * as anchorHost from '@thestralui/native/overlay/anchor'
import { bindSheetViewportHeight } from '@thestralui/ui/styling/ports/sheet-viewport'
import { getStableViewportHeight } from '@thestralui/native/environment/screen-height'
import { bindScreenReader } from '@thestralui/ui/runtime/ports/screen-reader'
import * as screenReaderHost from '@thestralui/native/environment/screen-reader'
import { bindSelectionReveal } from '@thestralui/ui/runtime/ports/selection-reveal'
import * as selectionRevealHost from '@thestralui/native/rendering/selection-reveal'
import { bindStylingHtmlPrimitives } from '@thestralui/ui/styling/html/primitives'
import * as primitivesNativeHost from './dom/primitives.native'
import { bindStylingPortsNativeHost } from '@thestralui/ui/styling/ports/native-host'
import { nativeHost as reactNativeHost } from '@thestralui/native/rendering/primitives.native'
import { bindTransparency } from '@thestralui/ui/runtime/ports/transparency'
import * as transparencyHost from '@thestralui/native/environment/transparency'
import { bindOptionalView } from '@thestralui/ui/runtime/ports/optional-view'
import * as optionalViewHost from '@thestralui/expo-modules/optional-view'

export function installNativeHosts() {
  bindDeviceFrames({ createFrameClock: framesHost.createFrameClock })
  bindDeviceImageRequests({ bindImageRequests: imageRequestsHost.bindImageRequests })
  bindDevicePreferences({ observePreferences: preferencesHost.observePreferences })
  bindDeviceServices({ createSystemServices: servicesHost.createSystemServices })
  bindDeviceShare({ createSharing: shareHost.createSharing })
  bindGradient({ createGradient: gradientHost.createGradient })
  bindImage({
    fitNativeImage: imageHost.fitNativeImage,
    createIntrinsicImage: imageHost.createIntrinsicImage,
  })
  bindPresentationHosts({
    createPresentationHosts: presentationHostsHost.createPresentationHosts,
    useAnchorTag: presentationHostsHost.useAnchorTag,
  })
  bindRuntimeOverlayPopupAnchor({ createAnchorObserver: anchorHost.createAnchorObserver })
  bindSheetViewportHeight(getStableViewportHeight)
  bindScreenReader({
    createScreenReaderStore: screenReaderHost.createScreenReaderStore,
    setReadingOrder: screenReaderHost.setReadingOrder,
  })
  bindSelectionReveal({
    createSelectionReveal: selectionRevealHost.createSelectionReveal,
  })
  bindStylingHtmlPrimitives({
    DOMImage: primitivesNativeHost.DOMImage,
    DOMText: primitivesNativeHost.DOMText,
    DOMTextInput: primitivesNativeHost.DOMTextInput,
    DOMView: primitivesNativeHost.DOMView,
  })
  bindStylingPortsNativeHost({
    View: reactNativeHost.View,
    Image: reactNativeHost.Image,
    Text: reactNativeHost.Text,
    TextInput: reactNativeHost.TextInput,
    ScrollView: reactNativeHost.ScrollView,
    Pressable: reactNativeHost.Pressable,
    Switch: reactNativeHost.Switch,
    RefreshControl: reactNativeHost.RefreshControl,
    ActivityIndicator: reactNativeHost.ActivityIndicator,
    Platform: reactNativeHost.Platform,
    I18nManager: reactNativeHost.I18nManager,
    PixelRatio: reactNativeHost.PixelRatio,
    findNodeHandle: reactNativeHost.findNodeHandle,
    StyleSheet: reactNativeHost.StyleSheet,
    Appearance: reactNativeHost.Appearance,
    PlatformColor: reactNativeHost.PlatformColor,
    processColor: (color) => reactNativeHost.processColor(color),
    useColorScheme: reactNativeHost.useColorScheme,
    Dimensions: reactNativeHost.Dimensions,
    useWindowDimensions: () => reactNativeHost.useWindowDimensions(),
    AccessibilityInfo: reactNativeHost.AccessibilityInfo,
    Alert: reactNativeHost.Alert,
    AppState: reactNativeHost.AppState,
    Animated: reactNativeHost.Animated,
    DeviceInfo: reactNativeHost.DeviceInfo,
    Linking: reactNativeHost.Linking,
    StatusBar: reactNativeHost.StatusBar,
    UIManager: reactNativeHost.UIManager,
    Keyboard: reactNativeHost.Keyboard,
    PanResponder: reactNativeHost.PanResponder,
  } as Parameters<typeof bindStylingPortsNativeHost>[0])
  bindTransparency({
    createTransparencySource: transparencyHost.createTransparencySource,
  })
  bindOptionalView({ optionalNativeView: optionalViewHost.optionalNativeView })
}
