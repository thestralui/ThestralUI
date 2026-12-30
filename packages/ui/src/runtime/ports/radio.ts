import type { ComponentRef } from 'react'

export let activateRadio: (button: ComponentRef<'button'> | null) => void

export let observeRadioKeys: (
  button: ComponentRef<'button'>,
  isArrowKeyPressedRef: {
    current: boolean
  }
) => (() => void) | undefined

export function bindRadio(host: {
  activateRadio: typeof activateRadio
  observeRadioKeys: typeof observeRadioKeys
}) {
  ;({ activateRadio, observeRadioKeys } = host)
}
