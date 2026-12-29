import type { GestureState } from '@thestralui/native'
import { ThestralUIProvider } from '@thestralui/web/internal-runtime'

export type { GestureState as GestureHandlerState } from '@thestralui/native'

export function isGestureHandlerEnabled(): boolean {
  return getGestureHandlerState().enabled
}

// A sheet can opt into native pans without enabling gesture presses.
export function getGestureHandlerState(): GestureState {
  return ThestralUIProvider.getSheetGestures() as GestureState
}
