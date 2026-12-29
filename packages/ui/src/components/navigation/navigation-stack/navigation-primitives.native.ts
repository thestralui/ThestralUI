import { getNativeCapabilities } from '../../../runtime/ports/control-mode'

import {
  createNavigationPrimitives,
  dismissSearchKeyboard,
} from '../../../runtime/ports/navigation'
import * as Native from '../../../styling/ports/native-host'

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
} from '../../../styling/ports/native-host'

export function hideSearchKeyboard(row: Native.View, restoring = false) {
  const material = getNativeCapabilities().modules.ThestralMaterial
  return dismissSearchKeyboard(row, restoring, material, Native.findNodeHandle)
}
