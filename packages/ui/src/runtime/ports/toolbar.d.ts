import type { ComponentRef, ReactElement, ReactNode, ReactPortal, Ref } from 'react'

export function toolbarSlot(register: Ref<ComponentRef<'div'>>): ReactElement
export function toolbarPortal(
  render: (children: ReactNode, host: ComponentRef<'div'>) => ReactPortal,
  host: ComponentRef<'div'>,
  tools: ReactNode,
  gap: number
): ReactPortal
