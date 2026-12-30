import type { ComponentRef, SyntheticEvent } from 'react'
import type { dispatchDiscrete } from '../overlay/layers'

type SelectionEvent = Parameters<typeof dispatchDiscrete>[2]
type Focus = { preventScroll?: boolean; focusVisible?: boolean }
type MenuItem = ComponentRef<'span'>

export let trackMenuInput: (isUsingKeyboardRef: {
  current: boolean
}) => (() => void) | undefined

export let observeDragEnd: (content: MenuItem | null, reset: () => void) => () => void

export let observeAnchorScroll: (
  getContent: () => MenuItem | null,
  getReference: () => unknown,
  dismiss: () => void
) => (() => void) | undefined

export let dispatchSelection: (
  menuItemEl: MenuItem,
  type: string,
  onSelect?: (event: SyntheticEvent['nativeEvent']) => void
) => SelectionEvent

export let beforeSelection: (
  item: MenuItem,
  start: () => void,
  dispatch: (target: MenuItem, event: SelectionEvent) => void
) => void

export let focusFirst: (candidates: MenuItem[], options: Focus) => void

export let isVisibleCommand: (node: MenuItem) => boolean

export let selectionEvent: (
  type: string,
  target: unknown
) => SyntheticEvent['nativeEvent']

export function bindSelectionEvent(create: typeof selectionEvent) {
  selectionEvent = create
}

export let activeMenuItem: (
  host: unknown
) => NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>> | null | undefined

export let commandLabel: (host: unknown) => string | undefined

export let focusCommand: (host: unknown, options?: Focus) => void

export let focusMatch: (host: unknown) => void

export let menuKeyOrigin: (
  target: MenuItem,
  panel: unknown
) => {
  inside: boolean
  editing: boolean
  frame: boolean
}

export let menuContains: (host: unknown, target: unknown) => boolean

export let nestedCommand: (event: unknown) => boolean | null

export let clickCommand: (host: unknown) => void

export let movedIntoPanel: (host: unknown, target: unknown) => boolean | 0 | undefined

export let commandBounds: (
  host: unknown
) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']> | undefined

export let submenuSide: (host: unknown) => string | undefined

export let focusVisibleCommand: (host: unknown) => boolean

export let focusSubmenu: (host: unknown) => void

export function bindMenuEvents(host: {
  trackMenuInput: typeof trackMenuInput
  observeDragEnd: typeof observeDragEnd
  observeAnchorScroll: typeof observeAnchorScroll
  dispatchSelection: typeof dispatchSelection
  beforeSelection: typeof beforeSelection
  focusFirst: typeof focusFirst
  isVisibleCommand: typeof isVisibleCommand
  activeMenuItem: typeof activeMenuItem
  commandLabel: typeof commandLabel
  focusCommand: typeof focusCommand
  focusMatch: typeof focusMatch
  menuKeyOrigin: typeof menuKeyOrigin
  menuContains: typeof menuContains
  nestedCommand: typeof nestedCommand
  clickCommand: typeof clickCommand
  movedIntoPanel: typeof movedIntoPanel
  commandBounds: typeof commandBounds
  submenuSide: typeof submenuSide
  focusVisibleCommand: typeof focusVisibleCommand
  focusSubmenu: typeof focusSubmenu
}) {
  ;({
    trackMenuInput,
    observeDragEnd,
    observeAnchorScroll,
    dispatchSelection,
    beforeSelection,
    focusFirst,
    isVisibleCommand,
    activeMenuItem,
    commandLabel,
    focusCommand,
    focusMatch,
    menuKeyOrigin,
    menuContains,
    nestedCommand,
    clickCommand,
    movedIntoPanel,
    commandBounds,
    submenuSide,
    focusVisibleCommand,
    focusSubmenu,
  } = host)
}
