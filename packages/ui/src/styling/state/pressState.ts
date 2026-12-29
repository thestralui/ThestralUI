import type { GestureResponderEvent } from '../controlInput'
import type { ThestralUIComponentEvents } from '../types/ThestralUIComponentEvents'

type Touch = (event: GestureResponderEvent) => void
type InputHandlers = {
  onPressIn: Touch
  onPressOut: Touch
  onPress: Touch
  onTouchMove?: Touch
  onTouchCancel?: Touch
  onTouchEnd?: Touch
}

// TextInput owns its responder and reports successful taps separately
// from releases. It does not recognize long presses for us.
export function createInputPress(
  composeEventHandlers: <E extends object>(
    first: (event: E) => void,
    second?: (event: E) => void
  ) => ((event: E) => void) | undefined
) {
  let start: GestureResponderEvent['nativeEvent'] | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let held = false
  let longPress: Touch | undefined
  function cancel() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    start = undefined
  }
  function move(event: GestureResponderEvent) {
    const point = event.nativeEvent
    if (
      start &&
      (start.identifier !== point.identifier ||
        Math.hypot(point.pageX - start.pageX, point.pageY - start.pageY) > 10)
    )
      cancel()
  }

  return {
    cancel,
    update(next?: Touch) {
      longPress = next
      if (!next) cancel()
    },
    handlers(
      events: ThestralUIComponentEvents,
      host: {
        onTouchMove?: Touch
        onTouchCancel?: Touch
        onTouchEnd?: Touch
      }
    ): InputHandlers {
      return {
        onPressIn(event: GestureResponderEvent) {
          cancel()
          held = false
          if (longPress) {
            event.persist?.()
            start = event.nativeEvent
            timer = setTimeout(() => {
              cancel()
              held = true
              longPress?.(event)
            }, events.delayLongPress ?? 500)
          }
          events.onPressIn?.(event)
        },
        onPressOut(event: GestureResponderEvent) {
          cancel()
          events.onPressOut?.(event)
        },
        onPress(event: GestureResponderEvent) {
          cancel()
          if (!held) events.onPress?.(event)
        },
        ...(events.onLongPress && {
          onTouchMove: composeEventHandlers(move, host.onTouchMove),
          onTouchCancel: composeEventHandlers(cancel, host.onTouchCancel),
          onTouchEnd: composeEventHandlers(cancel, host.onTouchEnd),
        }),
      }
    },
  }
}
