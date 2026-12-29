import type { ComponentRef } from 'react'

export function asCheckboxInput(host: unknown): ComponentRef<'input'> | null
export function observeCheckboxKeys(
  button: ComponentRef<'button'> | null
): (() => void) | undefined
