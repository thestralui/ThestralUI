import type { ComponentRef, KeyboardEvent, PointerEvent } from 'react'

type Host = ComponentRef<'span'>

export let menuDirection: (node: unknown) => 'ltr' | 'rtl' | undefined

export let menuOpener: () => NonNullable<
  ReturnType<ComponentRef<'span'>['querySelector']>
> | null

export let observePendingMenu: (
  node: unknown,
  dismiss: (event: KeyboardEvent['nativeEvent'] | PointerEvent['nativeEvent']) => void
) => () => void

export let isMenuAnchor: (node: unknown) => node is Host

export let focusMenuCommand: (node: unknown) => void

export let menuTriggerContains: (host: unknown, target: unknown) => boolean | undefined

export let menuTriggerOrder: (first: unknown, second: unknown) => 1 | -1

export let menuKeyTarget: (
  host: unknown,
  target: unknown
) => {
  own: boolean
  opensSubmenu: boolean
}

export let restoreMenuTrigger: (host: unknown, released: () => void) => void

export function bindMenuFocus(host: {
  menuDirection: typeof menuDirection
  menuOpener: typeof menuOpener
  observePendingMenu: typeof observePendingMenu
  isMenuAnchor: typeof isMenuAnchor
  focusMenuCommand: typeof focusMenuCommand
  menuTriggerContains: typeof menuTriggerContains
  menuTriggerOrder: typeof menuTriggerOrder
  menuKeyTarget: typeof menuKeyTarget
  restoreMenuTrigger: typeof restoreMenuTrigger
}) {
  ;({
    menuDirection,
    menuOpener,
    observePendingMenu,
    isMenuAnchor,
    focusMenuCommand,
    menuTriggerContains,
    menuTriggerOrder,
    menuKeyTarget,
    restoreMenuTrigger,
  } = host)
}
