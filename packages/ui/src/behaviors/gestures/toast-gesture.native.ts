import { getGestureHandler } from '../../styling/ports/native-controls'
import type { ReactElement } from 'react'
import { wrapGesture } from '../../runtime/ports/detector'

export function wrapToastGesture(
  gesture: unknown,
  children: ReactElement
): ReactElement | null {
  const { GestureDetector } = getGestureHandler().state
  return GestureDetector ? wrapGesture(GestureDetector, gesture, children) : null
}
