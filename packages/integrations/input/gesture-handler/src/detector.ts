import {
  createElement,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react'

export function wrapGesture(
  detector: ComponentType<{ gesture: unknown; children?: ReactNode }>,
  gesture: unknown,
  children: ReactElement
): ReactElement {
  return createElement(detector, { gesture }, children)
}
