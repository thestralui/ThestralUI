import type { ComponentRef, SyntheticEvent } from 'react'
import type { dispatchDiscrete } from '../overlay/layers'

type SelectionEvent = Parameters<typeof dispatchDiscrete>[2]
type Focus = { preventScroll?: boolean; focusVisible?: boolean }
type MenuItem = ComponentRef<'span'>
export function trackMenuInput(isUsingKeyboardRef: {
  current: boolean
}): (() => void) | undefined
export function observeDragEnd(content: MenuItem | null, reset: () => void): () => void
export function observeAnchorScroll(
  getContent: () => MenuItem | null,
  getReference: () => unknown,
  dismiss: () => void
): (() => void) | undefined
export function dispatchSelection(
  menuItemEl: MenuItem,
  type: string,
  onSelect?: (event: SyntheticEvent['nativeEvent']) => void
): SelectionEvent
export function beforeSelection(
  item: MenuItem,
  start: () => void,
  dispatch: (target: MenuItem, event: SelectionEvent) => void
): void
export function focusFirst(candidates: MenuItem[], options: Focus): void
export function isVisibleCommand(node: MenuItem): boolean
export function selectionEvent(
  type: string,
  target: unknown
): SyntheticEvent['nativeEvent']
export function activeMenuItem(
  host: unknown
): NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>> | null | undefined
export function commandLabel(host: unknown): string | undefined
export function focusCommand(host: unknown, options?: Focus): void
export function focusMatch(host: unknown): void
export function menuKeyOrigin(
  target: MenuItem,
  panel: unknown
): {
  inside: boolean
  editing: boolean
  frame: boolean
}
export function menuContains(host: unknown, target: unknown): boolean
export function nestedCommand(event: unknown): boolean | null
export function clickCommand(host: unknown): void
export function movedIntoPanel(host: unknown, target: unknown): boolean | 0 | undefined
export function commandBounds(
  host: unknown
): ReturnType<ComponentRef<'span'>['getBoundingClientRect']> | undefined
export function submenuSide(host: unknown): string | undefined
export function focusVisibleCommand(host: unknown): boolean
export function focusSubmenu(host: unknown): void
