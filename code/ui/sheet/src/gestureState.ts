import type { GestureState } from '@thestralui/native'
import { ThestralUIProvider } from '@thestralui/web/internal-runtime'

export function isGestureHandlerEnabled(): boolean {
  return getGestureHandlerState().enabled
}

// A sheet can opt into native pans without enabling gesture presses.
export function getGestureHandlerState(): GestureState {
  return ThestralUIProvider.getSheetGestures() as GestureState
}
