import type { ComponentRef } from 'react'

export function activateRadio(button: ComponentRef<'button'> | null): void
export function observeRadioKeys(
  button: ComponentRef<'button'>,
  isArrowKeyPressedRef: {
    current: boolean
  }
): (() => void) | undefined
