import { openLink } from '../../../runtime/ports/links'
import { Linking } from '../../../styling/ports/native-host'
import type { BreadcrumbItem } from './breadcrumbs.types'

export function destinationProps({ href, onPress }: BreadcrumbItem) {
  return {
    accessibilityRole: href === undefined ? ('button' as const) : ('link' as const),
    onPress:
      onPress ??
      (href === undefined ? undefined : () => openLink(Linking, href, () => {})),
  }
}
