import type { ComponentRef } from 'react'

export function observeTooltipScroll(
  trigger: ComponentRef<'button'> | null,
  close: () => void
): () => void | undefined
