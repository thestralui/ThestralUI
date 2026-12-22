import { Linking } from 'react-native'
import type { BreadcrumbItem } from './types'

export function destinationProps({ href, onPress }: BreadcrumbItem) {
  return {
    accessibilityRole: href === undefined ? ('button' as const) : ('link' as const),
    onPress:
      onPress ??
      (href === undefined ? undefined : () => Linking.openURL(href).catch(() => {})),
  }
}
