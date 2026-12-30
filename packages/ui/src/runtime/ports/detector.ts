import type { ComponentType, ReactElement, ReactNode } from 'react'

export let wrapGesture: (
  detector: ComponentType<{
    gesture: unknown
    children?: ReactNode
  }>,
  gesture: unknown,
  children: ReactElement
) => ReactElement

export function bindDetector(host: { wrapGesture: typeof wrapGesture }) {
  ;({ wrapGesture } = host)
}
