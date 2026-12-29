import { createContext } from 'react'

export {
  AccessibilityUtil,
  canUseDOM,
  clickProps,
  createDOMProps,
  dismissKeyboard,
  flattenStyle,
  ImageLoader,
  InteractionManager,
  isWebColor,
  LocaleProvider,
  mergeRefs,
  normalizeColor,
  Platform,
  processColor,
  processStyle,
  StyleSheet,
  TextAncestorContext,
  UIManager,
  useEvent,
  useHover,
  useLayoutEffect,
  useMergeRefs,
  usePlatformMethods,
} from '../rendering/dom'
export { createElement as unstable_createElement } from '../rendering/createElement/index'
export { NativeModules } from './NativeModules/index'
export { render } from '../rendering/render/index'
export { codegenNativeCommands } from './codegenNativeCommands'
export { codegenNativeComponent } from './codegenNativeComponent'

// animated - keep default as these are vendor files
export { default as Animated } from './vendor/react-native/Animated/Animated'
export { default as Easing } from './vendor/react-native/Animated/Easing'

// react-native - keep default as these are vendor files
export { default as NativeEventEmitter } from './vendor/react-native/EventEmitter/NativeEventEmitter'
export * as TurboModuleRegistry from './vendor/react-native/TurboModule/TurboModuleRegistry'

// APIs
export { AccessibilityInfo } from '../device/AccessibilityInfo/index'
export { Alert } from './Alert/index'
export { Appearance } from '../environment/Appearance/index'
export { AppRegistry } from '../rendering/AppRegistry/index'
export { AppState } from './AppState/index'
export { BackHandler } from './BackHandler/index'
export { Clipboard } from '../device/Clipboard/index'
export { DeviceEmitter, DeviceEmitter as DeviceEventEmitter } from './DeviceEmitter'
export { DeviceInfo } from './DeviceInfo/index'
export { Dimensions } from '../environment/Dimensions'
export { I18nManager } from '../environment/I18nManager/index'
export { Keyboard } from '../environment/Keyboard/index'

export { Linking } from '../device/Linking/index'
export { PanResponder } from './PanResponder/index'
export { PixelRatio } from '../environment/PixelRatio/index'
export { Share } from '../device/Share/index'
export { Vibration } from './Vibration/index'

// implemented components
export { FlatList } from './FlatList'
export { SectionList } from './SectionList'
export { VirtualizedList } from './VirtualizedList'
export { TouchableNativeFeedback } from '../input/TouchableNativeFeedback'

// unimplemented
export {
  UnimplementedView as DrawerLayoutAndroid,
  UnimplementedView as Switch,
  UnimplementedView as TouchableHighlight,
} from './UnimplementedView'

export {
  TouchableOpacity as Touchable,
  TouchableOpacity,
} from '../input/TouchableOpacity'
export { TouchableWithoutFeedback } from '../input/TouchableWithoutFeedback'

// components
export { ActivityIndicator } from '../rendering/ActivityIndicator/index'
export { Image } from '../rendering/Image/index'
export { ImageBackground } from '../rendering/ImageBackground/index'
export { KeyboardAvoidingView } from './KeyboardAvoidingView/index'
export { LogBox } from './LogBox/index'
export { Modal } from './Modal/index'
export { Pressable } from '../input/Pressable/index'
export { RefreshControl } from '../rendering/RefreshControl/index'
export { SafeAreaView } from '../rendering/SafeAreaView/index'
export { ScrollView } from '../rendering/ScrollView/index'
export type { ScrollViewRef, ScrollViewMethods } from '../rendering/ScrollView/index'
export { StatusBar } from './StatusBar/index'
export { Text } from '../rendering/Text/index'
export { TextInput } from '../rendering/TextInput/index'
export { View } from '../rendering/View/index'

// hooks
export { useColorScheme } from '../environment/useColorScheme/index'
export { useLocaleContext } from './useLocaleContext/index'
export { useWindowDimensions } from '../environment/useWindowDimensions/index'

export function requireNativeComponent(_name: string) {
  return function FakeComponent() {
    return null
  }
}

export const findNodeHandle = (_component: any) => {
  throw new Error('not supported - use ref instead')
}

// compat with rn:

export { unstable_batchedUpdates } from 'react-dom'

export const RootTagContext = createContext(null)
