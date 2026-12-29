import type { ComponentRef } from 'react'

type Control = NonNullable<ComponentRef<'label'>['parentElement']>
export function observeLabel(
  caption: ComponentRef<'label'>,
  controlRef: {
    current: Control | null
  },
  htmlFor: string,
  id: string
): (() => void) | undefined
export function disableLabel(caption: Control): () => void
