import type { ComponentRef } from 'react'

export let observeTooltipScroll: (
  trigger: ComponentRef<'button'> | null,
  close: () => void
) => () => void | undefined

export function bindTooltip(host: { observeTooltipScroll: typeof observeTooltipScroll }) {
  ;({ observeTooltipScroll } = host)
}
