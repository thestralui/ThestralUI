import type { KeyboardEvent } from 'react'

export let tabPressBlocked: (web: boolean, event: unknown) => boolean | undefined

export let activateTab: (event: KeyboardEvent, requestSelection: () => void) => void

export function bindTabPress(host: {
  tabPressBlocked: typeof tabPressBlocked
  activateTab: typeof activateTab
}) {
  ;({ tabPressBlocked, activateTab } = host)
}
