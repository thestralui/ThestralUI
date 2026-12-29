import type { GestureState } from '@thestralui/native'
import { getGestures } from './runtime'

export type { GestureState as GestureHandlerState } from '@thestralui/native'

export function isGestureHandlerEnabled(): boolean {
  return getGestureHandlerState().enabled
}

// A sheet can opt into native pans without enabling gesture presses.
export function getGestureHandlerState(): GestureState {
  const gestures = getGestures()
  return (gestures.sheet as GestureState | undefined) ?? gestures.press
}
