import { getGestureHandler, type GestureState } from '@thestralui/native'

export function updateGestureState(_state: GestureState, updates: Partial<GestureState>) {
  getGestureHandler().set(updates)
}
