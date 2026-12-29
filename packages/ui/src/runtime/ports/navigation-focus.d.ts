type Field = React.ComponentRef<'input'>
type Group = React.ComponentRef<'div'>
export function blurSearch(field: Field | null): void
export function focusVisibleSearch(field: Field | null): false | undefined
export function restoreSearch(group: Group | null): void
export function isSearchTarget(
  group: Group | null,
  target: React.SyntheticEvent['target']
): boolean
export function containsSearchFocus(
  group: Group,
  target: React.FocusEvent['relatedTarget']
): boolean
export function containsLinkSelection(link: React.ComponentRef<'span'>): boolean
