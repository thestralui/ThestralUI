import { getNativeCapabilities } from '@thestralui/web'

import { createNavigationPrimitives, dismissSearchKeyboard } from './navigationHosts'
import * as Native from 'react-native'

export const { enterKeyType, useVoiceOver, PortraitImage } =
  createNavigationPrimitives(Native)
export {
  I18nManager,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'

export function hideSearchKeyboard(row: Native.View, restoring = false) {
  const material = getNativeCapabilities().modules.ThestralMaterial
  return dismissSearchKeyboard(row, restoring, material, Native.findNodeHandle)
}
