import type { ReactNode, ReactPortal, Ref } from 'react'
import {
  createElement,
  createElementWithChildren,
} from '../rendering/createElement/index'

export function toolbarSlot(register: Ref<HTMLDivElement>) {
  return createElement('div', { ref: register, style: { display: 'contents' } })
}

export function toolbarPortal(
  render: (children: ReactNode, host: HTMLDivElement) => ReactPortal,
  host: HTMLDivElement,
  tools: ReactNode,
  gap: number
) {
  return render(
    createElementWithChildren(
      'div',
      {
        role: 'toolbar',
        style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap },
      },
      tools
    ),
    host
  )
}
