import type { GestureResponderEvent } from '../controlInput'
import type { ThestralUIComponentEvents } from '../types/ThestralUIComponentEvents'
type MenuPointer = {
  id: number
  absoluteX: number
  absoluteY: number
  x?: number
  y?: number
}
type MenuTouch = { numberOfTouches: number; changedTouches?: MenuPointer[] }

// Registration must not read the current gesture or start a hold during render.
export class MenuPressObserver {
  begin!: (event?: unknown) => void
  end!: (event?: unknown, fire?: boolean) => void

  private origin?: MenuPointer

  private pressEvent(event: MenuTouch) {
    const point = event?.changedTouches?.[0] ?? this.origin
    if (!point) return
    return {
      nativeEvent: {
        identifier: point.id,
        pageX: point.absoluteX,
        pageY: point.absoluteY,
        locationX: point.x,
        locationY: point.y,
        timestamp: Date.now(),
      },
    }
  }

  // This observer never activates, so it does not receive a tap recognizer's
  // movement or pointer checks. Use Android's 10 dp hold limit in window
  // coordinates, including when the first displaced sample arrives on UP.
  private accepts(event: MenuTouch) {
    const from = this.origin
    const to = event?.changedTouches?.[0]
    return (
      !from ||
      (to &&
        from.id === to.id &&
        Math.hypot(to.absoluteX - from.absoluteX, to.absoluteY - from.absoluteY) <= 10)
    )
  }

  down = (event: MenuTouch) => {
    // A fresh DOWN can follow an interrupted stream with no final event.
    this.cancel()
    if (event?.numberOfTouches > 1) return
    this.origin = event?.changedTouches?.[0]
    this.begin(this.pressEvent(event))
  }

  move = (event: MenuTouch) => {
    if (event?.numberOfTouches > 1 || !this.accepts(event)) this.cancel()
  }

  up = (event: MenuTouch) => {
    // Android reports how many contacts remain after this release.
    const fire = !event?.numberOfTouches && this.accepts(event)
    const release = this.pressEvent(event)
    this.origin = undefined
    this.end(release, fire)
  }

  cancel = () => {
    this.origin = undefined
    this.end()
  }
}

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
