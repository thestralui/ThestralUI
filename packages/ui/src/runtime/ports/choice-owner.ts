import type { ComponentRef } from 'react'

export let hasForm: (host: unknown) => boolean

export let restoreChecked: (input: ComponentRef<'input'>, checked: boolean) => void

export function bindChoiceOwner(host: {
  hasForm: typeof hasForm
  restoreChecked: typeof restoreChecked
}) {
  ;({ hasForm, restoreChecked } = host)
}
