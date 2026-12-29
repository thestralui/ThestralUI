import { getGestureHandler } from '@thestralui/native'
import type { ReactElement } from 'react'
import { wrapGesture } from './gestureDetector'

export function wrapToastGesture(
  gesture: unknown,
  children: ReactElement
): ReactElement | null {
  const { GestureDetector } = getGestureHandler().state
  return GestureDetector ? wrapGesture(GestureDetector, gesture, children) : null
}
