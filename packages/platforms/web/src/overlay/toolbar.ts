import { createElement, type ReactNode, type ReactPortal, type Ref } from 'react'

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
    createElement(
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
