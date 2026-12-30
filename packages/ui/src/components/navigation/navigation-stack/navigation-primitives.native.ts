import { getNativeCapabilities } from '../../../runtime/ports/control-mode'

import {
  createNavigationPrimitives,
  dismissSearchKeyboard,
} from '../../../runtime/ports/navigation'
import * as Native from '../../../styling/ports/native-host'

let primitives: ReturnType<typeof createNavigationPrimitives> | undefined
function getPrimitives() {
  return (primitives ??= createNavigationPrimitives(Native))
}

export function enterKeyType() {
  return getPrimitives().enterKeyType()
}
export function useVoiceOver() {
  return getPrimitives().useVoiceOver()
}
export function PortraitImage(props: { uri: string; onError: () => void }) {
  return getPrimitives().PortraitImage(props)
}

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
