import type { KeyboardEvent } from 'react'

export function tabPressBlocked(web: boolean, event: unknown): boolean | undefined
export function activateTab(event: KeyboardEvent, requestSelection: () => void): void
