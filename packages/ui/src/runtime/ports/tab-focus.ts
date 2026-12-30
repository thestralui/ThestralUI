import type * as React from 'react'

export let syncTabStop: (host: unknown) => void

export let focusTab: (
  event: React.KeyboardEvent,
  dir: string | undefined,
  action: (vertical: boolean) => 'Home' | 'End' | -1 | 0 | 1
) => void

export function bindTabFocus(host: {
  syncTabStop: typeof syncTabStop
  focusTab: typeof focusTab
}) {
  ;({ syncTabStop, focusTab } = host)
}
