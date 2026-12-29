import type { GestureState } from '../../../styling/ports/native-controls'
import { ThestralUIProvider } from '../../../runtime/ports/sheet'

export function isGestureHandlerEnabled(): boolean {
  return getGestureHandlerState().enabled
}

// A sheet can opt into native pans without enabling gesture presses.
export function getGestureHandlerState(): GestureState {
  return ThestralUIProvider.getSheetGestures() as GestureState
}
