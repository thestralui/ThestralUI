import type { ColorValue } from '../../../styling/ports/native-host'
import { navigation } from '../../../styling/ports/web-navigation'

export function navigationLabelColor(color: ColorValue | null, fallback: string) {
  if (typeof color === 'string') return color
  return (typeof color === 'number' && navigation.normalizeColor(color)) || fallback
}

export function navigationHintColor(ink: string, _surface: string) {
  return ink
}
