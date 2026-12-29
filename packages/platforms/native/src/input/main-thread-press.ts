import { useLayoutEffect, useRef, useState } from 'react'
import type { PressHandlers } from './pressability'

interface Touch {
  currentTarget:
    | number
    | {
        measure?(
          callback: (
            x: number,
            y: number,
            width: number,
            height: number,
            left: number,
            top: number
          ) => void
        ): void
      }
  target: unknown
  nativeEvent: {
    identifier: number
    timestamp: number
    pageX: number
    pageY: number
    touches: readonly unknown[]
  }
}

export function createPressEvents<GestureResponderEvent extends Touch>(
  readAndroid: () => boolean,
  hasExternalPressOwnership: () => boolean,
  useNativePressability: (
    config: object | null
  ) => PressHandlers<GestureResponderEvent> | null
) {
  // Match Pressability's 10 dp long-press movement limit. Returning to the
  // original point after leaving it must not restore a cancelled hold.
  function withinHoldDistance(down: GestureResponderEvent, event: GestureResponderEvent) {
    const from = down.nativeEvent
    const to = event.nativeEvent
    return (
      from.identifier === to.identifier &&
      Math.hypot(to.pageX - from.pageX, to.pageY - from.pageY) <= 10
    )
  }

  // Pressability tests the retention rectangle on MOVE only. Android can
  // coalesce the last movement into UP, even while press feedback is delayed.
  // Check the endpoint without replaying a MOVE that could re-enter a cancelled
  // press. Use the same per-edge defaults as React Native Pressability.
  type Edge = 'left' | 'right' | 'top' | 'bottom'
  type Insets = number | Partial<Record<Edge, number>> | null | undefined
  function insidePressRegion(
    down: GestureResponderEvent,
    event: GestureResponderEvent,
    hitSlop: Insets,
    retention: Insets
  ) {
    const { pageX, pageY } = event.nativeEvent
    if (pageX === down.nativeEvent.pageX && pageY === down.nativeEvent.pageY) return true
    // The default retention margin exceeds the hold slop on every edge.
    if (retention == null && withinHoldDistance(down, event)) return true
    const inset = (edge: Edge, fallback: number) =>
      (typeof hitSlop === 'number' ? hitSlop : (hitSlop?.[edge] ?? 0)) +
      (typeof retention === 'number' ? retention : (retention?.[edge] ?? fallback))

    // Fabric reports the responder's root-relative frame synchronously.
    // An unmeasured displacement must never activate a stale action later.
    const host = event.currentTarget
    let inside = false
    if (typeof host !== 'number') {
      host?.measure?.((_x, _y, width, height, left, top) => {
        inside =
          width > 0 &&
          height > 0 &&
          pageX > left - inset('left', 20) &&
          pageX < left + width + inset('right', 20) &&
          pageY > top - inset('top', 20) &&
          pageY < top + height + inset('bottom', 30)
      })
    }
    return inside
  }

  return function useMainThreadPressEvents(
    events: any,
    viewProps: any,
    enabled = true,
    _debugName?: string | null
  ) {
    const isAndroid = readAndroid()
    const active = enabled && Boolean(events)
    const pressTarget = events?.androidPressTarget
    const nativeID = viewProps.nativeID
    const pressActions = events?.androidPressActions
    // Null lets React Native skip allocation for inert views. After the first
    // activation a disabled config must replace the last live handlers.
    const [initialized, setInitialized] = useState(active)
    if (active && !initialized) setInitialized(true)
    const contact = useRef<GestureResponderEvent | 'cancelled' | null>(null)
    const pressActive = useRef<{
      event: GestureResponderEvent
      release?: (event: GestureResponderEvent) => void
    } | null>(null)
    const hold = useRef<{
      down: GestureResponderEvent
      deadline: number
      fired?: boolean
    } | null>(null)

    function endPress(e: GestureResponderEvent) {
      const press = pressActive.current
      if (!press) return
      pressActive.current = null
      press.release?.(e)
    }

    // Android can queue DOWN and UP during one busy JS turn. Pressability
    // then accepts a tap before its long-press timer can run. Recover only an
    // accepted touch release, preserving its geometry and cancellation checks.
    // A hold already delivered by the timer never reaches onPress.
    function androidPress(e: GestureResponderEvent) {
      const pending = hold.current
      if (
        pending &&
        e.nativeEvent.touches?.length === 0 &&
        e.nativeEvent.timestamp >= pending.deadline &&
        withinHoldDistance(pending.down, e)
      ) {
        return androidLongPress(pending.down, e)
      }
      return events.onPress?.(e)
    }

    function androidLongPress(e: GestureResponderEvent, release?: GestureResponderEvent) {
      const pending = hold.current
      if (!pending || pending.down !== e || pending.fired) return
      pending.fired = true
      // A menu boundary can take the contact after the grant.
      if (hasExternalPressOwnership()) {
        events.androidMenuHold?.cancel?.()
        return
      }
      // Menu slop can be tighter than the child's. Use the final sample
      // and the delay at grant, preserving DOWN for the public callback.
      events.androidMenuHold?.resolve?.(
        release ?? e,
        pending.deadline - e.nativeEvent.timestamp
      )
      events.onLongPress(e)
    }

    const handlers = useNativePressability(
      initialized || active
        ? {
            ...(active ? events : {}),
            ...(isAndroid && active && events.onLongPress && { onPress: androidPress }),
            // Pressability only starts tracking distance after delayPressIn.
            // It reads this handler at the timer and again to suppress a tap
            // on release. An early excursion must cancel the hold at each read.
            get onLongPress() {
              if (!active || !events.onLongPress) return
              if (!isAndroid) return events.onLongPress
              return hold.current ? androidLongPress : undefined
            },
            disabled: !active || events?.disabled,
            android_disableSound: true,
            onPressIn: active
              ? (e: GestureResponderEvent) => {
                  endPress(e)
                  pressActive.current = { event: e, release: events.onPressOut }
                  events.onPressIn?.(e)
                }
              : undefined,
            onPressOut: active ? endPress : undefined,
            hitSlop: viewProps.hitSlop,
            pressRectOffset: viewProps.pressRetentionOffset,
          }
        : null
    )
    // React Native keeps its press timer when a mounted view loses its
    // handlers. Terminate the persisted grant before a replacement action can
    // receive that timer or a release queued during the disabled interval.
    // Losing a hold handler after it fired must also terminate the grant.
    // Otherwise Pressability can send a second action to the remaining tap.
    useLayoutEffect(() => {
      const grant = contact.current
      if (active && !grant) return
      contact.current = null
      hold.current = null
      if (pressActive.current && (!active || events?.disabled || grant)) {
        endPress(pressActive.current.event)
      }
      if (grant && grant !== 'cancelled') handlers?.onResponderTerminate(grant)
    }, [active, events?.disabled, handlers, pressTarget, nativeID, pressActions])
    if (!active || !handlers) return

    const userStartShouldSet = viewProps.onStartShouldSetResponder
    const userStart = viewProps.onResponderStart
    const userGrant = viewProps.onResponderGrant
    const userRelease = viewProps.onResponderRelease
    const userTerminate = viewProps.onResponderTerminate
    const userTerminationRequest = viewProps.onResponderTerminationRequest
    const userMove = viewProps.onResponderMove
    const userClick = viewProps.onClick

    // The next event can already be down to one pointer (or none on UP).
    // Never let a replacement finger finish the original finger's tap or hold.
    // Deferred menu rows can move with a swipe as their sheet grows. The
    // release can land inside the same row even after crossing the screen.
    // Cancel on the first excursion, including one observed only at UP.
    const menuItem = (viewProps.role ?? viewProps.accessibilityRole) === 'menuitem'
    const cancelInvalidContact = (e: GestureResponderEvent) => {
      const grant = contact.current
      if (
        !grant ||
        grant === 'cancelled' ||
        (grant.nativeEvent.identifier === e.nativeEvent.identifier &&
          !(e.nativeEvent.touches?.length > 1) &&
          (!menuItem || withinHoldDistance(grant, e)))
      )
        return
      contact.current = 'cancelled'
      events.androidMenuHold?.cancel?.()
      hold.current = null
      handlers.onResponderTerminate(e)
      endPress(e)
    }

    const responderProps: Record<string, (event: GestureResponderEvent) => unknown> = {}
    if (isAndroid) {
      responderProps.onResponderStart = (e: GestureResponderEvent) => {
        cancelInvalidContact(e)
        userStart?.(e)
      }
    }

    // Feedback-only views observe bubbling touches without taking the grant
    // away from an actionable ancestor. Android cannot use an RNGH Manual
    // observer here, and the same policy applies without RNGH installed.
    if (events.observePressOnly) {
      const start = viewProps.onTouchStart
      const end = viewProps.onTouchEnd
      const cancel = viewProps.onTouchCancel
      responderProps.onTouchStart = (e) => {
        start?.(e)
        if (!events.observeUnclaimedPress && !hasExternalPressOwnership())
          events.onPressIn?.(e)
      }
      responderProps.onTouchEnd = (e) => {
        end?.(e)
        events.onPressOut?.(e)
      }
      responderProps.onTouchCancel = (e) => {
        cancel?.(e)
        events.onPressOut?.(e)
      }
    }
    responderProps.onStartShouldSetResponder = (e: GestureResponderEvent) => {
      // Passive observers have no opinion about responder negotiation. Preserve
      // the host's explicit answer, including absence of a claim.
      if (events.observePressOnly) {
        // RN stops asking ancestors as soon as a descendant claims the
        // responder. Raw touch-start events still bubble through all of them.
        if (events.observeUnclaimedPress && !hasExternalPressOwnership())
          events.onPressIn?.(e)
        return userStartShouldSet?.(e)
      }
      return (
        userStartShouldSet?.(e) ||
        (!hasExternalPressOwnership() && handlers.onStartShouldSetResponder())
      )
    }

    responderProps.onResponderGrant = (e: GestureResponderEvent) => {
      hold.current = null
      // Pressability starts a new timer on grant without cancelling the old
      // one if an interrupted stream never sent a release or termination.
      if (isAndroid && contact.current && contact.current !== 'cancelled') {
        handlers.onResponderTerminate(contact.current)
        contact.current = null
      }
      endPress(e)
      if (hasExternalPressOwnership()) return
      userGrant?.(e)
      if (isAndroid && e.nativeEvent.touches?.length > 1) {
        contact.current = 'cancelled'
        return
      }
      contact.current = e
      if (isAndroid && events.onLongPress && e.nativeEvent.touches?.length === 1) {
        const delayIn = Math.max(0, events.delayPressIn ?? 0)
        const delayHold = Math.max(10, events.delayLongPress ?? 500 - delayIn)
        hold.current = {
          down: e,
          deadline: e.nativeEvent.timestamp + delayIn + delayHold,
        }
      }
      return handlers.onResponderGrant(e)
    }

    responderProps.onResponderRelease = (e: GestureResponderEvent) => {
      if (!contact.current) return
      if (isAndroid) cancelInvalidContact(e)
      const grant = contact.current
      const cancelled = grant === 'cancelled'
      contact.current = null
      if (hasExternalPressOwnership()) {
        events.androidMenuHold?.cancel?.()
        hold.current = null
        if (!cancelled) handlers.onResponderTerminate(e)
        endPress(e)
        return
      }
      userRelease?.(e)
      if (!cancelled) {
        if (
          isAndroid &&
          e.nativeEvent.touches?.length === 0 &&
          !insidePressRegion(grant, e, viewProps.hitSlop, viewProps.pressRetentionOffset)
        ) {
          handlers.onResponderTerminate(e)
        } else {
          handlers.onResponderRelease(e)
        }
      }
      hold.current = null
    }

    responderProps.onResponderTerminate = (e: GestureResponderEvent) => {
      hold.current = null
      events.androidMenuHold?.cancel?.()
      userTerminate?.(e)
      if (contact.current && contact.current !== 'cancelled')
        handlers.onResponderTerminate(e)
      endPress(e)
      contact.current = null
    }

    responderProps.onResponderTerminationRequest = (e: GestureResponderEvent) =>
      userTerminationRequest?.(e) ?? handlers.onResponderTerminationRequest()

    responderProps.onResponderMove = (e: GestureResponderEvent) => {
      userMove?.(e)
      if (isAndroid) {
        cancelInvalidContact(e)
        // A narrow retention edge can cancel the native timer within 10 dp.
        // Returning to the cell reactivates taps only, never the pending hold.
        const pending = hold.current
        if (
          pending &&
          !pending.fired &&
          (!withinHoldDistance(pending.down, e) ||
            (viewProps.pressRetentionOffset != null &&
              !insidePressRegion(
                pending.down,
                e,
                viewProps.hitSlop,
                viewProps.pressRetentionOffset
              )))
        ) {
          hold.current = null
        }
      }
      if (contact.current && contact.current !== 'cancelled') handlers.onResponderMove(e)
    }

    responderProps.onClick = (e: GestureResponderEvent) => {
      userClick?.(e)
      if (hasExternalPressOwnership()) return
      // An accessibility activation or hardware click has no timed contact.
      // Keep a short touchscreen tap inert on long-press-only actions.
      if (
        events.androidPressActions === 2 &&
        events.onLongPress &&
        e.target === e.currentTarget &&
        !('pointerType' in e.nativeEvent)
      ) {
        events.onLongPress(e)
      } else handlers.onClick(e)
    }
    return responderProps
  }
}
