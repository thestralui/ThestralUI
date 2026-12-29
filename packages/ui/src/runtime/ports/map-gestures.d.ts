import type { Contact } from '../../../../contracts/src/input/gestures'

type Move = {
  nativeEvent: {
    touches: readonly Pick<Contact, 'pageX' | 'pageY'>[]
  }
}
export function mapGestures(
  pan: (x: number, y: number) => void,
  zoom: (step: number) => void
): {
  onStartShouldSetPanResponder: () => boolean
  onPanResponderGrant: () => void
  onPanResponderEnd: () => void
  onPanResponderMove: (
    event: Move,
    gesture: {
      dx: number
      dy: number
    }
  ) => void
}
