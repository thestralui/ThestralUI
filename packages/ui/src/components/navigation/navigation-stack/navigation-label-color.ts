import type { ColorValue } from '../../../styling/ports/native-host'
import { webNavigation } from '../../../styling/ports/web-navigation'

export function navigationLabelColor(color: ColorValue | null, fallback: string) {
  if (typeof color === 'string') return color
  return (typeof color === 'number' && webNavigation.normalizeColor(color)) || fallback
}

export { navigationHintColor } from '../../../runtime/ports/navigation'
