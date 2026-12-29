import type { ComponentRef, KeyboardEvent, PointerEvent } from 'react'

type Host = ComponentRef<'span'>
export function menuDirection(node: unknown): 'ltr' | 'rtl' | undefined
export function menuOpener(): NonNullable<
  ReturnType<ComponentRef<'span'>['querySelector']>
> | null
export function observePendingMenu(
  node: unknown,
  dismiss: (event: KeyboardEvent['nativeEvent'] | PointerEvent['nativeEvent']) => void
): () => void
export function isMenuAnchor(node: unknown): node is Host
export function focusMenuCommand(node: unknown): void
export function menuTriggerContains(host: unknown, target: unknown): boolean | undefined
export function menuTriggerOrder(first: unknown, second: unknown): 1 | -1
export function menuKeyTarget(
  host: unknown,
  target: unknown
): {
  own: boolean
  opensSubmenu: boolean
}
export function restoreMenuTrigger(host: unknown, released: () => void): void
