type Field = React.ComponentRef<'input'>
type Group = React.ComponentRef<'div'>

export let blurSearch: (field: Field | null) => void

export let focusVisibleSearch: (field: Field | null) => false | undefined

export let restoreSearch: (group: Group | null) => void

export let isSearchTarget: (
  group: Group | null,
  target: React.SyntheticEvent['target']
) => boolean

export let containsSearchFocus: (
  group: Group,
  target: React.FocusEvent['relatedTarget']
) => boolean

export let containsLinkSelection: (link: React.ComponentRef<'span'>) => boolean

export function bindNavigationFocus(host: {
  blurSearch: typeof blurSearch
  focusVisibleSearch: typeof focusVisibleSearch
  restoreSearch: typeof restoreSearch
  isSearchTarget: typeof isSearchTarget
  containsSearchFocus: typeof containsSearchFocus
  containsLinkSelection: typeof containsLinkSelection
}) {
  ;({
    blurSearch,
    focusVisibleSearch,
    restoreSearch,
    isSearchTarget,
    containsSearchFocus,
    containsLinkSelection,
  } = host)
}
