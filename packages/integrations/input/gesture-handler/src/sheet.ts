import { useMemo, type RefObject } from 'react'

export function useIdlePan(Gesture: any) {
  return useMemo(() => Gesture?.Pan().enabled(false), [Gesture])
}

export function sheetPan(
  Gesture: any,
  panGestureRef: RefObject<unknown>,
  callbacks: {
    begin(): void
    start(): void
    change(event: { translationY: number; velocityY: number }): void
    end(event: { velocityY: number }): void
    finalize(): void
  }
) {
  return (
    Gesture.Pan()
      .withRef(panGestureRef)
      // NO manualActivation - let both gestures run via simultaneousHandlers
      // activeOffsetY: activate pan when user moves 10px vertically (required on Android)
      .activeOffsetY([-10, 10])
      // failOffsetX: cancel pan if user moves 20px horizontally (horizontal scroll takes over)
      .failOffsetX([-20, 20])
      .shouldCancelWhenOutside(false)
      .onBegin(callbacks.begin)
      .onStart(callbacks.start)
      .onChange(callbacks.change)
      .onEnd(callbacks.end)
      .onFinalize(callbacks.finalize)
      .runOnJS(true)
  )
}
