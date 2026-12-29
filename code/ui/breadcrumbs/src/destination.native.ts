import { openLink } from './nativeLinks'
import { Linking } from 'react-native'
import type { BreadcrumbItem } from './types'

export function destinationProps({ href, onPress }: BreadcrumbItem) {
  return {
    accessibilityRole: href === undefined ? ('button' as const) : ('link' as const),
    onPress:
      onPress ??
      (href === undefined ? undefined : () => openLink(Linking, href, () => {})),
  }
}
