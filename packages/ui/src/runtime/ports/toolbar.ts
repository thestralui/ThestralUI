import type { ComponentRef, ReactElement, ReactNode, ReactPortal, Ref } from 'react'

export let toolbarSlot: (register: Ref<ComponentRef<'div'>>) => ReactElement

export let toolbarPortal: (
  render: (children: ReactNode, host: ComponentRef<'div'>) => ReactPortal,
  host: ComponentRef<'div'>,
  tools: ReactNode,
  gap: number
) => ReactPortal

export function bindToolbar(host: {
  toolbarSlot: typeof toolbarSlot
  toolbarPortal: typeof toolbarPortal
}) {
  ;({ toolbarSlot, toolbarPortal } = host)
}
