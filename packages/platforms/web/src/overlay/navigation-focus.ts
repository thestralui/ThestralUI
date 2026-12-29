type Field = React.ComponentRef<'input'>
type Group = React.ComponentRef<'div'>

export function blurSearch(field: Field | null) {
  field?.blur()
}

export function focusVisibleSearch(field: Field | null) {
  if (!field?.getClientRects().length) return false
  field.focus()
}

export function restoreSearch(group: Group | null) {
  group?.querySelector('input')?.focus()
}

export function isSearchTarget(
  group: Group | null,
  target: React.SyntheticEvent['target']
) {
  return target === group?.querySelector('input')
}

export function containsSearchFocus(
  group: Group,
  target: React.FocusEvent['relatedTarget']
) {
  return group.contains(target)
}

export function containsLinkSelection(link: React.ComponentRef<'span'>) {
  const selection = link.ownerDocument.getSelection()
  return !!selection && !selection.isCollapsed && link.contains(selection.anchorNode)
}

export function revealTab(node: unknown) {
  if (
    node &&
    typeof node === 'object' &&
    'scrollIntoView' in node &&
    typeof node.scrollIntoView === 'function'
  ) {
    node.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

export function isTabAnchor(node: unknown) {
  return typeof HTMLAnchorElement !== 'undefined' && node instanceof HTMLAnchorElement
}
