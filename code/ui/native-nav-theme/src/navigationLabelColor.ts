import type { ColorValue } from 'react-native'
import { navigation } from '@thestralui/react-native-web-lite/navigation'

export function navigationLabelColor(color: ColorValue | null, fallback: string) {
  if (typeof color === 'string') return color
  return (typeof color === 'number' && navigation.normalizeColor(color)) || fallback
}

export function navigationHintColor(ink: string, _surface: string) {
  return ink
}
