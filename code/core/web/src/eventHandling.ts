/**
 * Web event handling - maps RN-style events to DOM events
 */

import { webPressTarget } from './helpers/pressTarget'
import type { ThestralUIComponentStateRef } from './types'
import type { ThestralUIComponentEvents } from './interfaces/ThestralUIComponentEvents'

type EventKeys = keyof ThestralUIComponentEvents
type EventLikeObject = { [key in EventKeys]?: any }

function hasNestedPressTarget(target: Element, currentTarget: Element) {
  const owner = target !== currentTarget && target.closest?.(webPressTarget)
  return owner && owner !== currentTarget && currentTarget.contains(owner)
}

export function getWebEvents<E extends EventLikeObject>(
  events: E,
  instance: ThestralUIComponentStateRef,
  hostProps: Record<string, any>,
  webStyle = true
) {
  const handlers = {
    onMouseEnter: events.onMouseEnter,
    onMouseLeave: events.onMouseLeave,
    [webStyle ? 'onClick' : 'onPress']: events.onPress,
    onFocus: events.onFocus,
    onBlur: events.onBlur,
  }
  if (!events.onPressIn && !events.onPressOut && !events.onLongPress) return handlers

  if (instance.webPress) instance.webPress.onLongPress = events.onLongPress
  const begin = (e: any, touch: boolean) => {
    const press = (instance.webPress ??= {})
    if (touch) press.lastTouch = e.timeStamp
    else if (e.button !== 0 || isTouchEcho(e, press.lastTouch)) return
    if (press.active) return
    if (hasNestedPressTarget(e.target, e.currentTarget)) {
      // The browser can retarget the child's drag-off click to its enclosing row.
      press.suppressClick = true
      return
    }
    press.touchId = touch ? (e.changedTouches?.[0]?.identifier ?? -1) : undefined
    press.active = true
    press.cancel = (event) => {
      if (!matchesRelease(event, press.touchId)) return
      end(event, true)
    }
    press.suppressClick = false
    press.onLongPress = events.onLongPress
    if (press.onLongPress) {
      press.timer = setTimeout(() => {
        press.timer = undefined
        press.suppressClick = true
        press.onLongPress?.(e)
      }, hostProps.delayLongPress ?? 500)
    }
    events.onPressIn?.(e)
  }
  const end = (e: any, cancel: boolean) => {
    const press = instance.webPress
    if (!press?.active) return
    press.active = false
    press.cancel = undefined
    clearTimeout(press.timer)
    press.timer = undefined
    if (cancel) press.suppressClick = true
    events.onPressOut?.(e)
  }
  return {
    ...handlers,
    [webStyle ? 'onClick' : 'onPress']: (e: any) => {
      if (instance.webPress?.suppressClick && e.detail !== 0) {
        // Preserve the child's native action when the click reached it (e.g. a label).
        if (!hasNestedPressTarget(e.target, e.currentTarget)) e.preventDefault()
        e.stopPropagation()
        return
      }
      events.onPress?.(e)
    },
    onMouseDown: (e: any) => {
      begin(e, false)
      hostProps.onMouseDown?.(e)
    },
    onMouseUp: (e: any) => {
      if (
        instance.webPress?.touchId == null &&
        e.button === 0 &&
        !isTouchEcho(e, instance.webPress?.lastTouch)
      )
        end(e, false)
      hostProps.onMouseUp?.(e)
    },
    onMouseLeave: (e: any) => {
      if (instance.webPress?.touchId == null) end(e, true)
      events.onMouseLeave?.(e)
    },
    onTouchStart: (e: any) => {
      begin(e, true)
      hostProps.onTouchStart?.(e)
    },
    onTouchMove: (e: any) => {
      const touch = Array.from<Touch>(e.changedTouches ?? []).find(
        (item) => item.identifier === instance.webPress?.touchId
      )
      if (
        touch &&
        instance.webPress?.active &&
        e.currentTarget.ownerDocument.elementFromPoint
      ) {
        const target = e.currentTarget.ownerDocument.elementFromPoint(
          touch.clientX,
          touch.clientY
        )
        if (!e.currentTarget.contains(target)) end(e, true)
      }
      hostProps.onTouchMove?.(e)
    },
    onTouchEnd: (e: any) => {
      if (instance.webPress) instance.webPress.lastTouch = e.timeStamp
      if (matchesRelease(e, instance.webPress?.touchId)) end(e, false)
      hostProps.onTouchEnd?.(e)
    },
    onTouchCancel: (e: any) => {
      if (matchesRelease(e, instance.webPress?.touchId)) end(e, true)
      hostProps.onTouchCancel?.(e)
    },
  }
}

function matchesRelease(event: Event | TouchEvent, touchId?: number) {
  if (event.type === 'blur') return true
  if (event.type === 'mouseup')
    return touchId == null && (event as MouseEvent).button === 0
  const touches = (event as TouchEvent).changedTouches
  return (
    touchId != null &&
    (touchId === -1 ||
      Array.from(touches ?? []).some((touch) => touch.identifier === touchId))
  )
}

function isTouchEcho(event: any, lastTouch?: number) {
  return (
    event.nativeEvent?.sourceCapabilities?.firesTouchEvents ??
    (lastTouch !== undefined && event.timeStamp - lastTouch < 1000)
  )
}

// web doesn't need wrapping - events go directly on element
export function wrapWithGestureDetector(
  content: any,
  _gesture: any,
  _stateRef: { current: any },
  _isHOC?: boolean,
  _isCompositeComponent?: boolean,
  _hasRealPressEvents?: boolean
) {
  return content
}

// no-op on web, events attached via getWebEvents
export function useEvents(
  _events: any,
  _viewProps: any,
  _stateRef: { current: any },
  _staticConfig: any,
  _isHOC?: boolean,
  _isInsideNativeMenu?: boolean,
  _debugName?: string | null,
  _hasRealPressEvents?: boolean
) {
  return null
}
