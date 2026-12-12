import type { ColorValue } from 'react-native'

export function navigationLabelColor(color: ColorValue | null, fallback: string) {
  return color ?? fallback
}
