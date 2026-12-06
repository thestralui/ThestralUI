import { useRef } from 'react'
import { getGestureHandlerState } from './gestureState'
import type { useGestureHandlerPan as useNativeGestureHandlerPan } from './useGestureHandlerPan'

// The web drag surface uses PanResponder. An injected ScrollView still receives
// a stable simultaneousHandlers ref, which only a native GestureDetector fills.
export const useGestureHandlerPan: typeof useNativeGestureHandlerPan = () => ({
  panGesture: null,
  panGestureRef: useRef(null),
  gestureHandlerEnabled: getGestureHandlerState().enabled,
})
