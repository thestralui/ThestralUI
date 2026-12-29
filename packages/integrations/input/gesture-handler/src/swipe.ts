type Swipe = {
  translationX: number
  translationY: number
  velocityX: number
  velocityY: number
}

export function swipeGesture(
  Gesture: any,
  isHorizontal: boolean,
  activation: number,
  callbacks: {
    start(): void
    change(event: Swipe): void
    end(event: Swipe, success: boolean): void
    finalize(): void
  }
) {
  const pan = Gesture.Pan().shouldCancelWhenOutside(false).runOnJS(true)

  if (isHorizontal) {
    pan.activeOffsetX([-activation, activation])
    pan.failOffsetY([-20, 20])
  } else {
    pan.activeOffsetY([-activation, activation])
    pan.failOffsetX([-20, 20])
  }

  return pan
    .onStart(callbacks.start)
    .onChange(callbacks.change)
    .onEnd(callbacks.end)
    .onFinalize(callbacks.finalize)
}
