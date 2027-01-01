import { AppState, BackHandler } from 'react-native'
import type { DragOwner, DragPoint } from '@thestralui/contracts/input/drag'
import type { Contact } from '@thestralui/contracts/input/gestures'

type Sample = Pick<Contact, 'pageX' | 'pageY'> & {
  locationX: number
  locationY: number
  timestamp: number
  touches: readonly unknown[]
}
type Touch = { nativeEvent: Sample }

type Translation = {
  translationX: number
  translationY: number
  velocityX: number
  velocityY: number
  numberOfPointers?: number
}

export function responderSession(owner: DragOwner, gesture: boolean) {
  let first: Sample | undefined
  let last: typeof first
  let off: (() => void) | undefined
  let active = false
  let interrupted = false
  let finalized = false

  function release() {
    first = last = undefined
    active = interrupted = finalized = false
    off?.()
    off = undefined
  }
  function cancel() {
    release()
    owner.cancel()
  }
  function start({ nativeEvent: event }: Touch) {
    if (event.touches.length !== 1) return cancel()
    release()
    first = last = event
    owner.begin({ x: event.locationX, y: event.locationY, dx: 0, dy: 0, vx: 0, vy: 0 })
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel()
      return true
    })
    const state = AppState.addEventListener('change', (next) => {
      if (next !== 'active') cancel()
    })
    off = () => {
      back.remove()
      state.remove()
    }
  }
  function point(event: Sample): DragPoint {
    const dt = Math.max(1, event.timestamp - last!.timestamp)
    const dx = event.pageX - first!.pageX
    const dy = event.pageY - first!.pageY
    const vx = ((event.pageX - last!.pageX) * 1000) / dt
    const vy = ((event.pageY - last!.pageY) * 1000) / dt
    last = event
    return { x: first!.locationX + dx, y: first!.locationY + dy, dx, dy, vx, vy }
  }
  function move({ nativeEvent: event }: Touch) {
    if (event.touches.length > 1) cancel()
    if (!first) return false
    return owner.move(point(event))
  }
  function finish({ nativeEvent: event }: Touch) {
    if (!first || active || interrupted) return
    owner.end(point(event))
    release()
  }
  function translated(event: Translation): DragPoint {
    const { translationX: dx, translationY: dy, velocityX: vx, velocityY: vy } = event
    return { x: first!.locationX + dx, y: first!.locationY + dy, dx, dy, vx, vy }
  }
  return {
    release,
    handlers: {
      onTouchStart: start,
      onTouchEnd: finish,
      onTouchCancel() {
        // A successful native pan cancels the JS touch stream. The two event
        // queues may deliver that cancellation before or after pan.start.
        if (!gesture || finalized) return cancel()
        interrupted = true
      },
      ...(!gesture && {
        onMoveShouldSetResponderCapture: move,
        onResponderMove: move,
        onResponderRelease: finish,
        onResponderTerminate: cancel,
        onResponderTerminationRequest: () => false,
      }),
    },
    pan: {
      start() {
        active = true
      },
      change(event: Translation) {
        if ((event.numberOfPointers ?? 1) > 1) cancel()
        if (first) owner.move(translated(event))
      },
      end(event: Translation, success: boolean) {
        if (!first || !success || (event.numberOfPointers ?? 1) > 1) return cancel()
        owner.end(translated(event))
        release()
      },
      finalize() {
        finalized = true
        if (active || interrupted) cancel()
      },
    },
  }
}
