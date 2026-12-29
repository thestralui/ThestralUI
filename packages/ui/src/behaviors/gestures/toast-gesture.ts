import type { ReactElement } from 'react'

// Web drag handlers are attached directly to the DOM wrapper.
export function wrapToastGesture(
  _gesture: unknown,
  _children: ReactElement
): ReactElement | null {
  return null
}
