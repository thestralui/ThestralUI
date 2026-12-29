import type { ComponentRef, RefObject } from 'react'
type Host = ComponentRef<'span'>
export function activeElement(node: Host): unknown
export function focusFirst(
  candidates: ({ ref: RefObject<Host | null> } | undefined)[],
  options?: { preventScroll?: boolean }
): void
export function tabDirection(host: Host): string | undefined
export function isConnected(host: Host): boolean
export function shouldRestore(host: Host): boolean
export function containsTarget(host: Host, target: unknown): boolean
export function focusButton(host: Host): void
export function editsText(target: unknown): boolean
