import type { GestureState } from '@thestralui/native'

// Browser previews have no native gesture registry or frozen platform mode.
export function updateGestureState(state: GestureState, updates: Partial<GestureState>) {
  Object.assign(state, updates)
}
