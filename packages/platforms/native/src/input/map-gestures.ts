import type { Contact } from '../../../../contracts/src/input/gestures'

type Move = { nativeEvent: { touches: readonly Pick<Contact, 'pageX' | 'pageY'>[] } }
export function mapGestures(
  pan: (x: number, y: number) => void,
  zoom: (step: number) => void
) {
  const state = { x: 0, y: 0, distance: 0 }
  return {
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      state.x = 0
      state.y = 0
      state.distance = 0
    },
    onPanResponderEnd: () => {
      // A replacement contact can arrive before the remaining finger moves.
      state.distance = 0
    },
    onPanResponderMove: (event: Move, gesture: { dx: number; dy: number }) => {
      const [first, second] = event.nativeEvent.touches
      if (first && second) {
        const current = Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY)
        if (
          state.distance &&
          (current > state.distance * 1.7 || current < state.distance / 1.7)
        ) {
          zoom(current > state.distance ? 1 : -1)
          state.distance = current
        } else if (!state.distance) state.distance = current
      } else {
        pan(state.x - gesture.dx, state.y - gesture.dy)
        state.distance = 0
      }
      state.x = gesture.dx
      state.y = gesture.dy
    },
  }
}
