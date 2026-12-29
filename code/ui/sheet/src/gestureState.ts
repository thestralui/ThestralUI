import { getSheetGestureHandlerState } from '@thestralui/native'

export type { GestureState as GestureHandlerState } from '@thestralui/native'
export { getSheetGestureHandlerState as getGestureHandlerState }

export function isGestureHandlerEnabled(): boolean {
  return getSheetGestureHandlerState().enabled
}
