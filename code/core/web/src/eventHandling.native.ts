/**
 * Native event handling - uses RNGH when available, falls back to responder system
 */

import { composeEventHandlers } from '@thestralui/helpers'
import type { GestureResponderEvent } from '@thestralui/react-native-types'
import { getGestureHandler } from '@thestralui/native'
import React, { useRef } from 'react'
import { Platform, View } from 'react-native'
import { useMainThreadPressEvents } from './helpers/mainThreadPressEvents'
import type { ThestralUIComponentEvents } from './interfaces/ThestralUIComponentEvents'
import type { StaticConfig, ThestralUIComponentStateRef } from './types'

const isFabric = !!(globalThis as any).nativeFabricUIManager

// Android (new arch + RNGH 2.30) freezes the JS thread when many press clauses
// components each attach a Gesture.Manual()...onTouchesDown observer (e.g. a
// sheet with several buttons / inputs). Each handler opts into RNGH's
// pointer-data pipeline (needsPointerData), and the combined coordination
// cost recreates the same setJSResponder freeze c345b5fc28 was supposed to
// have killed. iOS Fabric absorbs the cost; Android Fabric doesn't.
// Skip the observer + wrap on Android — press-clause visuals fall through to
// the standard responder path via the synthesized event handlers.
// computed lazily: the native core bundle is also loaded by the compiler for
// static extraction, where Platform's init runs after this module's. A
// top-level read of Platform.OS sees Platform === undefined and crashes the
// loader. Reading on first call defers until after all module inits complete.
let isAndroidCache: boolean | undefined
const getIsAndroid = () => {
  if (isAndroidCache === undefined) {
    isAndroidCache = Platform?.OS === 'android'
  }
  return isAndroidCache
}

let isNativeDesktopCache: boolean | undefined
const getIsNativeDesktop = () => {
  if (isNativeDesktopCache === undefined) {
    isNativeDesktopCache = Platform?.OS === 'macos' || Platform?.OS === 'windows'
  }
  return isNativeDesktopCache
}

type MenuPointer = {
  id: number
  absoluteX: number
  absoluteY: number
  x?: number
  y?: number
}
type MenuTouch = { numberOfTouches: number; changedTouches?: MenuPointer[] }

// Registration must not read the current gesture or start a hold during render.
class MenuPressObserver {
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

// TextInput owns its responder and reports successful taps separately
// from releases. It does not recognize long presses for us.
function createInputPress() {
  type Touch = (event: GestureResponderEvent) => void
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
    ) {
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

const responderClaim = () => true
const responderWrapperStyle = { display: 'contents' } as const

// web events not used on native
export function getWebEvents() {
  return {}
}

export function useEvents(
  events: any,
  viewProps: any,
  stateRef: { current: ThestralUIComponentStateRef },
  staticConfig: StaticConfig,
  isHOC?: boolean,
  isInsideNativeMenu?: boolean,
  debugName?: string | null,
  hasRealPressEvents?: boolean
) {
  const input = React.useMemo(
    () => (staticConfig.isInput ? createInputPress() : null),
    [staticConfig.isInput]
  )
  const longPress = events?.onLongPress
  React.useLayoutEffect(() => input?.update(longPress), [input, longPress])
  React.useLayoutEffect(() => input?.cancel, [input])

  // focus/blur events always attached directly
  if (events) {
    if (events.onFocus) {
      viewProps['onFocus'] = events.onFocus
    }
    if (events.onBlur) {
      viewProps['onBlur'] = events.onBlur
    }
    if (getIsNativeDesktop()) {
      if (events.onMouseEnter) {
        viewProps['onMouseEnter'] = events.onMouseEnter
      }
      if (events.onMouseLeave) {
        viewProps['onMouseLeave'] = events.onMouseLeave
      }
    }
  }

  // hasPressEvents includes events.onPress synthesized just for press clauses
  // visuals; hasRealPressEvents is true only when the caller passed a real
  // handler. the distinction matters for arbitration: press-clause-only gestures
  // must not steal ownership from a real-handler ancestor (e.g. Link asChild's
  // navigate handler merged onto a child View by Slot).
  const hasPressEvents = events?.onPress

  const gh = getGestureHandler()

  // track whether this component has ever had press events to keep hooks
  // ordering stable across renders (gesture is created once per mount).
  if (hasPressEvents) {
    stateRef.current.hasHadEvents = true
  }
  if (hasRealPressEvents) {
    stateRef.current.hasRealPressEvents = true
  }

  const everEnabled = Boolean(hasPressEvents || stateRef.current.hasHadEvents)
  const isUsingRNGH = gh.isEnabled

  // NOW handle early returns (after all hooks are called)
  // THESE BRANCHES ARE NEVER CHANGING RENDER-TO-RENDER

  // input special case - TextInput needs press events attached directly (not via RNGH)
  if (staticConfig.isInput) {
    if (events && input) {
      Object.assign(viewProps, input.handlers(events, viewProps))
    }

    // inputs don't use gesture handler
    return null
  }

  // HOC special case - pass press events to the inner component instead of wrapping
  // HOC components may return null which crashes GestureDetector (it tries to access
  // _internalInstanceHandle on a null native view). By passing events down, the inner
  // component handles gesture detection at its own level.
  //
  // Composite component special case - when styled() wraps a non-ThestralUI component
  // (e.g. component wrappers), the elementType becomes that composite component.
  // GestureDetector/responder wrapping around a composite component breaks during
  // re-renders triggered by press-clause state changes (the gesture/responder loses
  // attachment to the native view through the composite layers). Pass events as props
  // so they flow through to the inner native View.
  const isCompositeComponent =
    !isHOC && staticConfig.Component && typeof staticConfig.Component !== 'string'

  if (isHOC || isCompositeComponent) {
    if (events) {
      const { onPressIn, onPressOut, onPress, onLongPress, delayLongPress } = events
      Object.assign(viewProps, {
        onPressIn,
        onPressOut,
        onPress,
        onLongPress,
        delayLongPress,
      })
    }
    // HOCs and composite components don't use gesture handler at this level
    return null
  }

  // rngh path - logic (hooks already called above)
  if (isUsingRNGH) {
    // rngh path - hooks
    const callbacksRef = useRef<any>(isUsingRNGH ? {} : null)
    const gestureRef = useRef<any>(null)
    // pairs pressIn with exactly one pressOut across the Manual observer's
    // touchesDown/touchesUp/touchesCancelled/finalize channels. RNGH can drop a
    // trailing touch event (the handler is re-attached to a new view mid-touch,
    // or cancelled without a touch-cancel), and because the press state lives in
    // the component's own state a dropped release latches the press look with no
    // event left to clear it. Guarding here means a stray duplicate release is a
    // no-op while a missing one is caught by onFinalize / the detach clear below.
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const longPressedRef = useRef(false)
    const clearLongPress = () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
    React.useEffect(() => clearLongPress, [])
    const pressActiveRef = useRef(false)
    const beginPress = (e?: any) => {
      if (pressActiveRef.current) return
      // The manual observer stays mounted while its trigger is disabled.
      if (
        isInsideNativeMenu &&
        (stateRef.current.layoutDisconnected || !callbacksRef.current.onPress)
      )
        return
      pressActiveRef.current = true
      if (isInsideNativeMenu) {
        stateRef.current.cancelNativeMenuPress = () => {
          clearLongPress()
          pressActiveRef.current = false
          stateRef.current.cancelNativeMenuPress = undefined
        }
        clearLongPress()
        longPressedRef.current = false
        if (callbacksRef.current.onLongPress) {
          longPressTimerRef.current = setTimeout(() => {
            longPressTimerRef.current = null
            if (stateRef.current.layoutDisconnected) return
            longPressedRef.current = true
            callbacksRef.current.onLongPress?.(e ?? {})
          }, callbacksRef.current.delayLongPress ?? 500)
        }
      }
      callbacksRef.current.onPressIn?.(e ?? {})
    }
    const endPress = (e?: any, firePress = false) => {
      clearLongPress()
      if (!pressActiveRef.current) return
      pressActiveRef.current = false
      if (isInsideNativeMenu) {
        stateRef.current.cancelNativeMenuPress = undefined
        // RNGH can deliver the last sample after a recycled trigger unmounts.
        if (stateRef.current.layoutDisconnected) return
      }
      if (firePress && !longPressedRef.current) callbacksRef.current.onPress?.(e ?? {})
      callbacksRef.current.onPressOut?.(e ?? {})
    }

    // native menu triggers leave responder ownership to the adapter.
    // Real press handlers use the responder system for delivery even when RNGH
    // is configured. RNGH Tap begin/end ordering is not stable enough for
    // nested ThestralUI press arbitration, and Fabric can mount a stale Tap that
    // claims responder but never finalizes. The responder path is the source of
    // truth RN already uses for innermost press ownership.
    //
    // Android press-clause-only fallback: wire synthesized press handlers to the
    // responder system on viewProps instead of an RNGH Manual observer (which
    // freezes Android — see top-of-file isAndroid comment). Hook is called
    // unconditionally here for stable hooks order; useMainThreadPressEvents
    // no-ops when enabled is false.
    const useResponderFallback = Boolean(
      !isInsideNativeMenu &&
      (hasRealPressEvents ||
        events?.observeUnclaimedPress ||
        (getIsAndroid() && hasPressEvents))
    )
    Object.assign(
      viewProps,
      useMainThreadPressEvents(events, viewProps, useResponderFallback, debugName)
    )

    if (everEnabled) {
      // store callbacks in refs so gesture doesn't need to be recreated on every render
      callbacksRef.current = hasPressEvents
        ? {
            onPressIn: events.onPressIn,
            onPressOut: events.onPressOut,
            onPress: events.onPress,
            onLongPress: events.onLongPress,
            delayLongPress: events.delayLongPress,
          }
        : {}

      if (useResponderFallback) {
        // The responder path owns this contact. Clear
        // any cached press-clause observer from an earlier render so it cannot
        // double-fire after onPress appears dynamically.
        // No observer will run for this component after the swap, so an
        // in-flight press from that observer is definitionally orphaned —
        // release it before dropping the gesture.
        endPress()
        gestureRef.current = null
        return null
      }

      // only create gesture once, callbacks are read from ref
      if (!gestureRef.current) {
        const { Gesture } = gh.state

        if (isInsideNativeMenu) {
          // Inside native menus on Android: use Manual gesture with manualActivation
          // so it never goes ACTIVE (which would send ACTION_CANCEL to MenuView).
          // Press callbacks fire via onTouchesDown/Up instead.
          const press = new MenuPressObserver()
          const manual = Gesture.Manual()
            .runOnJS(true)
            .manualActivation(true)
            .onTouchesDown(press.down)
            .onTouchesMove(press.move)
            .onTouchesUp(press.up)
            .onTouchesCancelled(press.cancel)
            .onFinalize(press.cancel)
          press.begin = beginPress
          press.end = endPress
          gestureRef.current = manual
        } else if (!getIsAndroid()) {
          // press-clause-only (events.onPress was synthesized to drive press state
          // visuals, no user handler): use Manual + manualActivation. Touch
          // observation runs on the UI thread for fast press-clause feedback,
          // but the gesture never activates → never claims responder/ownership,
          // so a real-handler ancestor still wins arbitration. This is the fix
          // for nested press scenarios like <Link asChild><View><Button/></View></Link>
          // where the View carries the merged navigate onPress and the inner
          // press-styled Button must not steal the press.
          //
          // Android: skipped — see isAndroid comment at top. Synthesized
          // press-clause handlers fall through to viewProps responder events.
          //
          // onFinalize is the safety net for a release RNGH never delivers as a
          // touch event (handler cancelled/failed without a touch-cancel): it
          // fires on the gesture's own end/cancel and clears the latch.
          gestureRef.current = Gesture.Manual()
            .runOnJS(true)
            .manualActivation(true)
            .onTouchesDown((e: any) => beginPress(e))
            .onTouchesUp((e: any) => {
              endPress(e, true)
            })
            .onTouchesCancelled((e: any) => endPress(e))
            .onFinalize(() => endPress())
        }
      }
      // TODO update viewProps.hitSlop / events.delayLongPress!

      return gestureRef.current
    }

    return null
  }

  Object.assign(
    viewProps,
    useMainThreadPressEvents(events, viewProps, hasPressEvents, debugName)
  )

  return null
}

export function wrapWithGestureDetector(
  content: any,
  gesture: any,
  _stateRef: { current: ThestralUIComponentStateRef },
  isHOC?: boolean,
  isCompositeComponent?: boolean,
  hasRealPressEvents?: boolean
) {
  // Skip wrapping for HOC and composite components - they pass press events
  // to the inner component via props instead of using GestureDetector
  if (isHOC || isCompositeComponent) {
    return content
  }

  const gh = getGestureHandler()
  const { GestureDetector } = gh.state

  // Only wrap when useEvents actually produced an RNGH gesture. Real press
  // handlers are responder-delivered; wrapping them in a no-op GestureDetector
  // recreates the same stale Tap/dead-zone failure mode this path avoids.
  if (!GestureDetector || !gesture) {
    return content
  }

  // press-clause-only observers (Manual + manualActivation gesture) must never
  // claim the responder — otherwise a nested press-styled ThestralUI child would
  // preempt a real-handler ancestor (e.g. <Link asChild><View><Button/></View></Link>
  // where the View carries the merged navigate handler and the inner Button
  // has only press clauses). The Manual gesture observes touches on the UI thread
  // for fast press-clause visuals without participating in arbitration.
  if (!hasRealPressEvents) {
    return React.createElement(GestureDetector, { gesture }, content)
  }

  if (isFabric) {
    // attach responder claim directly to the gesture target. on Fabric this
    // does not conflict with RNGH because the responder path goes through
    // nativeFabricUIManager.setIsJSResponder, not UIManager.setJSResponder
    // (which RNGH intercepts on Paper). avoids a wrapper view, so layout is
    // unchanged and we don't trip Fabric's display:contents -> ForceFlattenView.
    // The claim is what blocks a parent RN Pressable from firing when a press
    // lands on this ThestralUI component (NestedPressExclusive).
    //
    // Do NOT also set onResponderTerminationRequest: false here — that would
    // refuse to release the responder when a parent ScrollView's pan tries to
    // take over, leaving the press stuck "down" for the whole scroll and
    // firing onPress on release. The default (allow termination) lets the
    // ScrollView scroll naturally while the start-claim still blocks parent
    // Pressables from receiving the touch.
    const claimed = React.cloneElement(content, {
      onStartShouldSetResponder: responderClaim,
    })
    return React.createElement(GestureDetector, { gesture }, claimed)
  }

  // Paper: keep the hoisted display:contents wrapper. claiming on the gesture
  // target itself triggers RNGH's setJSResponder coordination conflict and
  // freezes long lists (c345b5fc28). Same as Fabric, only claim on start —
  // don't deny termination, or parent ScrollViews can't take the responder
  // back when the user starts scrolling.
  return React.createElement(
    View,
    {
      collapsable: false,
      style: responderWrapperStyle,
      onStartShouldSetResponder: responderClaim,
    },
    React.createElement(GestureDetector, { gesture }, content)
  )
}
