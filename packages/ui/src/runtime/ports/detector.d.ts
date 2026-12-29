import type { ComponentType, ReactElement, ReactNode } from 'react'

export function wrapGesture(
  detector: ComponentType<{
    gesture: unknown
    children?: ReactNode
  }>,
  gesture: unknown,
  children: ReactElement
): ReactElement
