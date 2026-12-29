import type { ComponentRef } from 'react'

type Viewport = ComponentRef<'span'>

export let observeToastHeight: (
  setViewportHeight: (height: number) => void
) => (() => void) | undefined

export let observeToastShortcut: (
  viewport: Viewport,
  hotkey: readonly string[],
  expand: () => void
) => () => void

export let revealToastBottom: (host: unknown) => void

export let toastHeight: (host: unknown) => number | undefined

export let toastContains: (viewport: Viewport, target: unknown) => boolean

export let toastFocused: (viewport: Viewport) => boolean

export let focusAdjacentToast: (current: Viewport) => void

export function bindToastViewport(host: {
  observeToastHeight: typeof observeToastHeight
  observeToastShortcut: typeof observeToastShortcut
  revealToastBottom: typeof revealToastBottom
  toastHeight: typeof toastHeight
  toastContains: typeof toastContains
  toastFocused: typeof toastFocused
  focusAdjacentToast: typeof focusAdjacentToast
}) {
  ;({
    observeToastHeight,
    observeToastShortcut,
    revealToastBottom,
    toastHeight,
    toastContains,
    toastFocused,
    focusAdjacentToast,
  } = host)
}
