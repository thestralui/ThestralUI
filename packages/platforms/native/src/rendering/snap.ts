import type { ConnectSnap, SnapEvent } from '@thestralui/contracts/rendering/snap'

export const connectSnap: ConnectSnap = (target, move, settle, axis) => {
  // RN reports and accepts physical left offsets in either writing direction.
  const convert = (x: number) =>
    axis?.direction === 'rtl' ? Math.max(0, axis.range()) - x : x
  let active = false
  let dragging = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let offset = 0
  function cancel() {
    clearTimeout(timer)
    active = dragging = false
  }
  function finish() {
    if (!active || dragging) return
    cancel()
    settle(offset)
  }
  function scroll(event: SnapEvent) {
    // No user drag precedes an echo of our own nonanimated correction.
    if (!active) return
    const { x, y } = event.nativeEvent.contentOffset
    offset = axis?.horizontal ? convert(x) : y
    move(offset)
    clearTimeout(timer)
    if (!dragging) timer = setTimeout(finish, 100)
  }
  return {
    moveTo(distance) {
      cancel()
      target.scrollTo(
        axis?.horizontal
          ? { x: convert(distance), animated: false }
          : { y: distance, animated: false }
      )
    },
    dispose: cancel,
    onScroll: scroll,
    onScrollBeginDrag() {
      clearTimeout(timer)
      active = dragging = true
    },
    onScrollEndDrag(event) {
      dragging = false
      scroll(event)
    },
    onMomentumScrollEnd(event) {
      if (dragging) return
      scroll(event)
      finish()
    },
  }
}
