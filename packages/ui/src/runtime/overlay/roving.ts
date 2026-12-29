import type { ComponentRef, RefObject } from 'react'
type Host = ComponentRef<'span'>

export let activeElement: (node: Host) => unknown

export let focusFirst: (
  candidates: ({ ref: RefObject<Host | null> } | undefined)[],
  options?: { preventScroll?: boolean }
) => void

export let tabDirection: (host: Host) => string | undefined

export let isConnected: (host: Host) => boolean

export let shouldRestore: (host: Host) => boolean

export let containsTarget: (host: Host, target: unknown) => boolean

export let focusButton: (host: Host) => void

export let editsText: (target: unknown) => boolean

export function bindRuntimeOverlayRoving(host: {
  activeElement: typeof activeElement
  focusFirst: typeof focusFirst
  tabDirection: typeof tabDirection
  isConnected: typeof isConnected
  shouldRestore: typeof shouldRestore
  containsTarget: typeof containsTarget
  focusButton: typeof focusButton
  editsText: typeof editsText
}) {
  ;({
    activeElement,
    focusFirst,
    tabDirection,
    isConnected,
    shouldRestore,
    containsTarget,
    focusButton,
    editsText,
  } = host)
}
