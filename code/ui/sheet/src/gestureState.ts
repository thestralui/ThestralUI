/**
 * Re-export gesture state from @thestralui/native.
 * Sheet uses this for backward compatibility with existing code.
 */

import { type GestureState } from '@thestralui/native'
import { updateGestureState } from './updateGestureState'

export type { GestureState as GestureHandlerState } from '@thestralui/native'

const SHEET_GESTURE_STATE_KEY = '__thestralui_sheet_gesture_state__'

function getSheetGestureHandlerState(): GestureState {
  const g = globalThis as typeof globalThis & {
    [SHEET_GESTURE_STATE_KEY]?: GestureState
    __thestralui_gesture__?: GestureState
  }

  // Reading the shared host registry never needs to construct a press gesture.
  return (
    g[SHEET_GESTURE_STATE_KEY] ??
    (g.__thestralui_gesture__ ??= {
      enabled: false,
      Gesture: null,
      GestureDetector: null,
      ScrollView: null,
      RootView: null,
    })
  )
}

// backward compat helpers
export function isGestureHandlerEnabled(): boolean {
  return getSheetGestureHandlerState().enabled
}

export function getGestureHandlerState(): GestureState {
  return getSheetGestureHandlerState()
}

export function setGestureHandlerState(updates: Partial<GestureState>): void {
  const g = globalThis as typeof globalThis & {
    [SHEET_GESTURE_STATE_KEY]?: GestureState
  }

  const sheetState = g[SHEET_GESTURE_STATE_KEY]
  if (sheetState) {
    Object.assign(sheetState, updates)
    return
  }

  updateGestureState(getSheetGestureHandlerState(), updates)
}

// alias for backward compatibility
export const setGestureState = setGestureHandlerState
