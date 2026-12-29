type Swipe = {
  translationX: number
  translationY: number
  velocityX: number
  velocityY: number
}

export let swipeGesture: <Gesture>(
  Gesture: { Pan(): Gesture },
  isHorizontal: boolean,
  activation: number,
  callbacks: {
    start(): void
    change(event: Swipe): void
    end(event: Swipe, success: boolean): void
    finalize(): void
  }
) => Gesture

export function bindSwipe(host: { swipeGesture: typeof swipeGesture }) {
  ;({ swipeGesture } = host)
}
