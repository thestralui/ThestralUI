/**
 * Native event handling - uses RNGH when available, falls back to responder system
 */

import { composeEventHandlers } from '@thestralui/helpers'
import type { GestureResponderEvent } from '@thestralui/react-native-types'
import { getGestureHandler } from '@thestralui/native'
import React from 'react'
import { Platform, View } from 'react-native'
import { useMainThreadPressEvents } from './helpers/mainThreadPressEvents.native'
import type { ThestralUIComponentEvents } from './interfaces/ThestralUIComponentEvents'
import type { StaticConfig, ThestralUIComponentStateRef } from './types'

import { renderer } from './helpers/renderer'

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

// Native hosts collect props in a fresh output object. Only include handlers
// that are actually present so existing host callbacks are not overwritten.
function attachFocusEvents(viewProps: any, events: any) {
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
}

// A manual observer belongs to one mounted gesture host. Its handlers are
// stable across renders, but they see only the most recently committed props.
function createManualPress(isInsideNativeMenu: boolean) {
  let host: ThestralUIComponentStateRef
  let callbacks: Partial<ThestralUIComponentEvents> = {}
  let active = false
  let held = false
  let timer: ReturnType<typeof setTimeout> | null = null
  const clearLongPress = () => {
    if (timer) clearTimeout(timer)
    timer = null
  }
  const beginPress = (e?: any) => {
    if (active) return
    // The manual observer stays mounted while its trigger is disabled.
    if (isInsideNativeMenu && (host.layoutDisconnected || !callbacks.onPress)) return
    active = true
    if (isInsideNativeMenu) {
      host.cancelNativeMenuPress = () => {
        clearLongPress()
        active = false
        host.cancelNativeMenuPress = undefined
      }
      clearLongPress()
      held = false
      if (callbacks.onLongPress) {
        timer = setTimeout(() => {
          timer = null
          if (host.layoutDisconnected) return
          held = true
          callbacks.onLongPress?.(e ?? {})
        }, callbacks.delayLongPress ?? 500)
      }
    }
    callbacks.onPressIn?.(e ?? {})
  }
  const endPress = (e?: any, firePress = false) => {
    clearLongPress()
    if (!active) return
    active = false
    if (isInsideNativeMenu) {
      host.cancelNativeMenuPress = undefined
      // RNGH can deliver the last sample after a recycled trigger unmounts.
      if (host.layoutDisconnected) return
    }
    if (firePress && !held) callbacks.onPress?.(e ?? {})
    callbacks.onPressOut?.(e ?? {})
  }

  function createGesture() {
    const { Gesture } = getGestureHandler().state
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
      return manual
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
      return Gesture.Manual()
        .runOnJS(true)
        .manualActivation(true)
        .onTouchesDown((e: any) => beginPress(e))
        .onTouchesUp((e: any) => {
          endPress(e, true)
        })
        .onTouchesCancelled((e: any) => endPress(e))
        .onFinalize(() => endPress())
    }

    return null
  }

  return {
    createGesture,
    clearLongPress,
    update(
      nextHost: ThestralUIComponentStateRef,
      events: ThestralUIComponentEvents | null,
      useResponder: boolean
    ) {
      host = nextHost
      callbacks = events ?? {}
      // A responder replacing a manual observer will not receive its final
      // touch. Release any orphaned press exactly once, after commit.
      if (useResponder) endPress()
    },
  }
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

  const isHost =
    !staticConfig.isInput &&
    !isHOC &&
    (!staticConfig.Component || typeof staticConfig.Component === 'string')
  const isUsingRNGH = isHost && getGestureHandler().isEnabled
  const hasPressEvents = Boolean(events?.onPress)
  const [hadPressEvents, setHadPressEvents] = React.useState(hasPressEvents)
  if (hasPressEvents && !hadPressEvents) setHadPressEvents(true)

  // Real handlers use RN's innermost responder arbitration. On Android even
  // synthetic press feedback must avoid Manual's pointer-data pipeline.
  const responder =
    isHost &&
    (isUsingRNGH
      ? !isInsideNativeMenu &&
        Boolean(
          hasRealPressEvents ||
          events?.observeUnclaimedPress ||
          (getIsAndroid() && hasPressEvents)
        )
      : hasPressEvents)
  const responderEvents = useMainThreadPressEvents(
    events,
    viewProps,
    responder,
    debugName
  )
  const observe = isUsingRNGH && (hadPressEvents || hasPressEvents)
  const manual = React.useMemo(
    () => (observe ? createManualPress(!!isInsideNativeMenu) : null),
    [observe, isInsideNativeMenu]
  )
  const gesture = React.useMemo(
    () => (manual && !responder ? manual.createGesture() : null),
    [manual, responder]
  )
  React.useLayoutEffect(() => {
    const host = stateRef.current
    if (hasPressEvents) host.hasHadEvents = true
    if (hasRealPressEvents) host.hasRealPressEvents = true
    manual?.update(host, hasPressEvents ? events : null, responder)
  })
  React.useEffect(() => manual?.clearLongPress, [manual])

  attachFocusEvents(viewProps, events)
  if (input) {
    if (events) Object.assign(viewProps, input.handlers(events, viewProps))
    return null
  }

  // A composite may return null or swap its host. Forward handlers so the
  // actual inner View owns the responder and GestureDetector.
  if (!isHost) {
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
    return null
  }

  Object.assign(viewProps, responderEvents)
  return gesture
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

  if (renderer(globalThis).fabric) {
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
