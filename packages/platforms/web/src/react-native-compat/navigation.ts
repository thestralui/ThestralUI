import { Platform, StyleSheet, normalizeColor } from '../rendering/dom'
import { I18nManager } from '../environment/I18nManager/index'
import { Pressable } from '../input/Pressable/index'
import { ScrollView } from '../rendering/ScrollView/index'
import { Text } from '../rendering/Text/index'
import { TextInput } from '../rendering/TextInput/index'
import { View } from '../rendering/View/index'
import { useWindowDimensions } from '../environment/useWindowDimensions/index'

export const navigation = {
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
