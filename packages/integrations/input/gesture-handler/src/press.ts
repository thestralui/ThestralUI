import {
  canClaimPress,
  withinPressDistance,
  type PressOwnershipState,
} from '../../../../core/src/interaction/press'
import type { PressGestureConfig } from '../../../../contracts/src/input/pointer'

type GesturePoint = {
  absoluteX: number
  absoluteY: number
}
type GestureBeginEvent = Partial<GesturePoint>
type GestureTouchEvent = {
  changedTouches?: GesturePoint[]
  allTouches?: GesturePoint[]
}

function getEventPointerId(e: any): number | null {
  const pointerId =
    e?.pointerId ??
    e?.pointer?.id ??
    e?.event?.pointerId ??
    e?.event?.pointer?.id ??
    e?.nativeEvent?.pointerId ??
    e?.nativeEvent?.id ??
    e?.event?.nativeEvent?.pointerId ??
    e?.event?.nativeEvent?.id ??
    null

  return pointerId == null || Number.isNaN(pointerId) ? null : Number(pointerId)
}

export function createPressGesture(
  Gesture: any,
  config: PressGestureConfig<unknown>,
  pressState: PressOwnershipState,
  resetStaleOwner: (now: number) => void,
  resetPressOwner: () => void
): any {
  if (!Gesture) return null

  const longPressDuration = config.delayLongPress ?? 500

  // unique token for this gesture instance - used to track ownership
  const myToken = {}
  // mutable gesture state kept on an object so handler bodies that get
  // workletized by react-native-worklets (>=0.7.4) see live values.
  // primitive `let`s get frozen into the worklet's serialized __closure
  // at factory time, so reassignments from workletized handlers never
  // propagate out. object property mutation goes through the captured
  // reference and is always observed.
  const flags = {
    didLongPress: false,
    didPressIn: false,
    pressInTimer: null as ReturnType<typeof setTimeout> | null,
    // absolute (screen) coords of the press start, and whether the finger
    // has since travelled far enough to be treated as a scroll/drag.
    moveStartX: null as number | null,
    moveStartY: 0,
    cancelledByMove: false,
  }

  // A child can take ownership while its parent's tap is still pending.
  const GRACE_PERIOD_MS = 24

  const tryClaimOwnership = (e: any) => {
    const now = Date.now()
    resetStaleOwner(now)

    const currentPointerId = getEventPointerId(e)
    if (canClaimPress(pressState, currentPointerId)) {
      pressState.owner = myToken
      pressState.ownerSource = 'internal'
      pressState.ownerPointerId = currentPointerId
      pressState.timestamp = now
    }
  }

  const isOwner = () => pressState.owner === myToken

  const releaseOwnership = () => {
    if (flags.pressInTimer) {
      clearTimeout(flags.pressInTimer)
      flags.pressInTimer = null
    }
    if (pressState.owner === myToken) {
      resetPressOwner()
    }
  }

  const firePressIn = (e: any) => {
    if (!flags.didPressIn && isOwner()) {
      flags.didPressIn = true
      config.onPressIn?.(e)
    }
  }

  const schedulePressIn = (e: any) => {
    if (flags.pressInTimer) {
      clearTimeout(flags.pressInTimer)
    }
    flags.pressInTimer = setTimeout(() => {
      flags.pressInTimer = null
      if (isOwner()) {
        firePressIn(e)
      }
    }, GRACE_PERIOD_MS + 1)
  }

  // Tap gesture for regular presses.
  //
  // maxDuration is long so long-presses aren't cut off. We deliberately do
  // not use RNGH's .maxDistance(): it measures finger travel in the gesture
  // view's own coordinate space, so a view that translates under a
  // stationary finger (a sheet sliding on keyboard open/close, a sheet open
  // animation) reads as finger movement and silently cancels the press -
  // onPress never fires. Instead onTouchesMove tracks the finger in
  // absolute (screen) coordinates and cancels only on genuine finger
  // travel. That also makes scroll-cancels-press work for any scroll
  // container, since the press cancels itself instead of depending on a
  // parent RNGH gesture to steal the touch.
  const tap = Gesture.Tap()
    .runOnJS(true)
    .maxDuration(10000) // allow very long presses
    .onBegin((e: GestureBeginEvent) => {
      flags.didLongPress = false
      flags.didPressIn = false
      flags.cancelledByMove = false
      flags.moveStartX = typeof e.absoluteX === 'number' ? e.absoluteX : null
      flags.moveStartY = typeof e.absoluteY === 'number' ? e.absoluteY : 0
      tryClaimOwnership(e)
      // Defer onPressIn until after the grace window so child pressables
      // can steal ownership, but flush it on tap end for very fast taps.
      schedulePressIn(e)
    })
    .onTouchesMove((e: GestureTouchEvent) => {
      if (flags.cancelledByMove || flags.moveStartX === null) return
      const touch = e.changedTouches?.[0] ?? e.allTouches?.[0]
      if (!touch) return
      const dx = touch.absoluteX - flags.moveStartX
      const dy = touch.absoluteY - flags.moveStartY
      if (withinPressDistance(dx, dy)) return
      // finger has travelled far enough to be a scroll/drag, not a tap.
      // release the press state now (mid-scroll, so it doesn't stay stuck)
      // and make onEnd skip onPress on finger lift.
      flags.cancelledByMove = true
      if (flags.pressInTimer) {
        clearTimeout(flags.pressInTimer)
        flags.pressInTimer = null
      }
      if (flags.didPressIn) {
        flags.didPressIn = false
        config.onPressOut?.(e)
      }
      releaseOwnership()
    })
    .onEnd((e: unknown) => {
      if (isOwner() && !flags.didLongPress && !flags.cancelledByMove) {
        firePressIn(e)
        config.onPress?.(e)
      }
    })
    .onFinalize((e: unknown) => {
      if (isOwner()) {
        config.onPressOut?.(e)
        releaseOwnership()
      } else if (flags.didPressIn) {
        // we already fired onPressIn but lost ownership before finalize
        // (e.g. finger dragged onto a sibling pressable and that one
        // claimed ownership). fire onPressOut so callers can clear their
        // press state - otherwise the press clause stays stuck on this view.
        flags.didPressIn = false
        config.onPressOut?.(e)
      }
    })

  if (config.hitSlop) tap.hitSlop(config.hitSlop)

  // if no long press handler, just use tap
  if (!config.onLongPress) return tap

  // LongPress gesture for long press handling
  const longPress = Gesture.LongPress()
    .runOnJS(true)
    .minDuration(longPressDuration)
    .onStart((e: any) => {
      flags.didLongPress = true
      if (isOwner()) {
        firePressIn(e)
        config.onLongPress?.(e)
      }
    })

  if (config.hitSlop) longPress.hitSlop(config.hitSlop)

  // exclusive: longPress has priority, tap is fallback for quick presses
  return Gesture.Exclusive(longPress, tap)
}
