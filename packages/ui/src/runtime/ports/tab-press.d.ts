import type { ComponentRef, SyntheticEvent } from 'react'

export function disabledTabList(event: unknown): boolean
export function activateTab(
  event: {
    key: string
    currentTarget: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>
    target: SyntheticEvent['target']
  },
  requestSelection: () => void
): boolean
