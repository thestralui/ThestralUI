import type { ConnectSnap, SnapEvent } from '@thestralui/contracts/rendering/snap'

export const connectSnap: ConnectSnap = (target, move, settle, axis) => {
  // RN reports and accepts physical left offsets in either writing direction.
  const convert = (x: number) =>
    axis?.direction === 'rtl' ? Math.max(0, axis.range()) - x : x
  let active = false
  let dragging = false
  let disposed = false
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
    if (disposed) return
    const { x, y } = event.nativeEvent.contentOffset
    const next = axis?.horizontal ? convert(x) : y
    // Keyboard and accessibility scrolls can arrive without a drag. Ignore
    // pixel-rounded echoes of the last correction or settled position.
    if (!active && Math.abs(next - offset) < 1) return
    active = true
    offset = next
    move(offset)
    clearTimeout(timer)
    if (!dragging) timer = setTimeout(finish, 100)
  }
  return {
    moveTo(distance) {
      cancel()
      offset = distance
      target.scrollTo(
        axis?.horizontal
          ? { x: convert(distance), animated: false }
          : { y: distance, animated: false }
      )
    },
    dispose() {
      disposed = true
      cancel()
    },
    onScroll: scroll,
    onScrollBeginDrag() {
      clearTimeout(timer)
      active = dragging = true
    },
    onScrollEndDrag(event) {
      if (!dragging) return
      dragging = false
      scroll(event)
    },
    onMomentumScrollEnd(event) {
      if (!active || dragging) return
      scroll(event)
      finish()
    },
  }
}
