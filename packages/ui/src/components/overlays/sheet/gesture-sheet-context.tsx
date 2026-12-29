import { createContext, useRef, type RefObject } from 'react'

// The scroll view pairs its native scroll gesture with the enclosing Sheet's pan.
export const SheetPanGestureRefContext = createContext<RefObject<any> | null>(null)

import { getGestureHandlerState } from './gesture-state'

// An injected web scroll view still receives a stable simultaneousHandlers ref.
// Only a native GestureDetector fills the ref.
export function useWebSheetPan(
  _config?: Parameters<typeof import('./use-gesture-handler-pan').useGestureHandlerPan>[0]
) {
  return {
    panGesture: null,
    panGestureRef: useRef(null),
    gestureHandlerEnabled: getGestureHandlerState().enabled,
  }
}
