import { useWebSheetPan } from './GestureSheetContext'
import type { useGestureHandlerPan as useNativeGestureHandlerPan } from './useGestureHandlerPan'

export const useGestureHandlerPan: typeof useNativeGestureHandlerPan = useWebSheetPan
