// Preserve the host namespace. Reading it eagerly can initialize device modules
// before the native runtime has registered them.
import * as nativeHost from 'react-native'
export { nativeHost }
export {
  Animated,
  Appearance,
  Dimensions,
  I18nManager,
  Keyboard,
  Linking,
  PixelRatio,
  Platform,
  StyleSheet,
  findNodeHandle,
  processColor,
  useColorScheme,
  type GestureResponderEvent,
  type KeyboardMetrics,
  type ViewInstance,
} from 'react-native'
