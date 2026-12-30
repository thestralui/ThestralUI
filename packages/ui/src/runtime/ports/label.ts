import type { ComponentRef } from 'react'

type Control = NonNullable<ComponentRef<'label'>['parentElement']>

export let observeLabel: (
  caption: ComponentRef<'label'>,
  controlRef: {
    current: Control | null
  },
  htmlFor: string,
  id: string
) => (() => void) | undefined

export let disableLabel: (caption: Control) => () => void

export function bindLabel(host: {
  observeLabel: typeof observeLabel
  disableLabel: typeof disableLabel
}) {
  ;({ observeLabel, disableLabel } = host)
}
