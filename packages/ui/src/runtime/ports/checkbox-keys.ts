import type { ComponentRef } from 'react'

export let asCheckboxInput: (host: unknown) => ComponentRef<'input'> | null

export let observeCheckboxKeys: (
  button: ComponentRef<'button'> | null
) => (() => void) | undefined

export function bindCheckboxKeys(host: {
  asCheckboxInput: typeof asCheckboxInput
  observeCheckboxKeys: typeof observeCheckboxKeys
}) {
  ;({ asCheckboxInput, observeCheckboxKeys } = host)
}
