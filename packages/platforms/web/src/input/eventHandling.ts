/**
 * Web event handling - maps RN-style events to DOM events
 */

import { webPressTarget } from '../../../../core/src/style/to-css/webPressTarget'
type PressInstance = {
  webPress?: {
    active?: boolean
    touchId?: number
    cancel?: (event: Event) => void
    lastTouch?: number
    suppressClick?: boolean
    timer?: ReturnType<typeof setTimeout>
    onLongPress?: (event: any) => void
  }
}
type EventLikeObject = {
  onBlur?: (event: any) => void
  onFocus?: (event: any) => void
  onLongPress?: (event: any) => void
  onMouseEnter?: (event: any) => void
  onMouseLeave?: (event: any) => void
  onPress?: (event: any) => void
  onPressIn?: (event: any) => void
  onPressOut?: (event: any) => void
}

const pendingMoves = new WeakMap<object, (point: MouseEvent | Touch) => void>()

function hasNestedPressTarget(target: Element, currentTarget: Element) {
  if (target === currentTarget) return false
  // React portals share an event tree but not a hit target. Plain browser
  // controls also own their click even if they aren't library pressables.
  if (!currentTarget.contains(target)) return true
  const owner = target.closest?.(
    `${webPressTarget},button,a[href],input,select,textarea,summary,[contenteditable]:not([contenteditable=false]),[role=button],[role=link]`
  )
  return owner && owner !== currentTarget && currentTarget.contains(owner)
}

export function getWebEvents<E extends EventLikeObject>(
  events: E,
  instance: PressInstance,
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
    // The contact belongs to the record that received it. A virtualized
    // list can rebind the same DOM node to a new callback mid-gesture.
    const onLongPress = events.onLongPress
    if (onLongPress) {
      const host = e.currentTarget as HTMLElement
      const { id } = host
      const identity = host.getAttribute('data-testid')
      const origin = touch ? e.changedTouches?.[0] : e
      const startX = origin?.clientX
      const startY = origin?.clientY
      // React clears currentTarget once dispatch finishes. Preserve the
      // original host without retaining it on the instance after release.
      const held = Object.create(e, { currentTarget: { value: host } })
      const moved = (point: MouseEvent | Touch) => {
        if (Math.hypot(point.clientX - startX, point.clientY - startY) > 10) {
          end(held, true)
        }
      }
      pendingMoves.set(press, moved)
      press.timer = setTimeout(() => {
        press.timer = undefined
        pendingMoves.delete(press)
        if (
          !host.isConnected ||
          host.id !== id ||
          host.getAttribute('data-testid') !== identity
        ) {
          end(held, true)
          return
        }
        press.suppressClick = true
        onLongPress(held)
      }, hostProps.delayLongPress ?? 500)
    }
    events.onPressIn?.(e)
  }
  const end = (e: any, cancel: boolean) => {
    const press = instance.webPress
    if (!press?.active) return
    pendingMoves.delete(press)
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
      if (hasNestedPressTarget(e.target, e.currentTarget)) {
        // An explicitly web-mapped slot delegates clicks from descendants.
        // A portal shares the React tree but is outside the slotted host.
        if (
          (hostProps.asChild === 'web' || hostProps.asChild === 'except-style-web') &&
          e.currentTarget.contains(e.target) &&
          !e.defaultPrevented
        ) {
          events.onPress?.(e)
        }
        return
      }
      if (instance.webPress?.suppressClick && e.detail !== 0) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      events.onPress?.(e)
    },
    onPointerDown: (e: any) => {
      // Compatibility mouse events after touch have no new mouse
      // pointerdown. A physical mouse or pen starts a distinct gesture.
      if (e.pointerType !== 'touch' && instance.webPress) {
        instance.webPress.lastTouch = undefined
      }
      hostProps.onPointerDown?.(e)
    },
    onMouseDown: (e: any) => {
      begin(e, false)
      hostProps.onMouseDown?.(e)
    },
    onMouseMove: (e: any) => {
      const press = instance.webPress
      if (press?.active && press.touchId == null) pendingMoves.get(press)?.(e)
      hostProps.onMouseMove?.(e)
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
      if (touch && instance.webPress?.active) pendingMoves.get(instance.webPress)?.(touch)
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
