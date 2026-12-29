import type { ComponentRef } from 'react'

type Viewport = ComponentRef<'span'>
export function observeToastHeight(
  setViewportHeight: (height: number) => void
): (() => void) | undefined
export function observeToastShortcut(
  viewport: Viewport,
  hotkey: readonly string[],
  expand: () => void
): () => void
export function revealToastBottom(host: unknown): void
export function toastHeight(host: unknown): number | undefined
export function toastContains(viewport: Viewport, target: unknown): boolean
export function toastFocused(viewport: Viewport): boolean
export function focusAdjacentToast(current: Viewport): void
