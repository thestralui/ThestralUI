import {
  Platform,
  StyleSheet,
  normalizeColor,
} from '@thestralui/react-native-web-internals'
import { I18nManager } from './I18nManager/index'
import { Pressable } from './Pressable/index'
import { ScrollView } from './ScrollView/index'
import { Text } from './Text/index'
import { TextInput } from './TextInput/index'
import { View } from './View/index'
import { useWindowDimensions } from './useWindowDimensions/index'

export const navigation: typeof import('../types/navigation').navigation = {
  I18nManager: {
    get isRTL() {
      return I18nManager.getConstants().isRTL
    },
  },
  normalizeColor,
  Platform,
  StyleSheet,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
}
