import type { BreadcrumbItem } from './breadcrumbs.types'

export function destinationProps(
  { href, onPress, render }: BreadcrumbItem,
  menu = false
) {
  if (render) return { render }
  // A menu supplies its own role. Keep native button activation for an action
  // there, and let the text host handle Enter on callback-only links in the trail.
  return menu && href === undefined
    ? { render: 'button' as const, type: 'button' as const, onPress }
    : { render: 'a' as const, href, onPress }
}
