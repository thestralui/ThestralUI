import type * as React from 'react'

export function syncTabStop(host: unknown): void
export function focusTab(
  event: React.KeyboardEvent,
  dir: string | undefined,
  action: (vertical: boolean) => 'Home' | 'End' | -1 | 0 | 1
): void
