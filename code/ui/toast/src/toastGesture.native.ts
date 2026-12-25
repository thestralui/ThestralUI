import { getGestureHandler } from '@thestralui/native'
import { createElement, type ReactElement } from 'react'

export function wrapToastGesture(
  gesture: unknown,
  children: ReactElement
): ReactElement | null {
  const { GestureDetector } = getGestureHandler().state
  return GestureDetector ? createElement(GestureDetector, { gesture }, children) : null
}
