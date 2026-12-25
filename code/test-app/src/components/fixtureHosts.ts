import { getGestureHandler } from '@thestralui/native'

export {
  Animated,
  Appearance,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ModalProps,
} from 'react-native'

export function hasNativeGestureHandler() {
  return getGestureHandler().isEnabled
}
