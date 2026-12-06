/**
 * Native pointer events - maps pointer events to touch/responder events
 *
 * Implements setPointerCapture/releasePointerCapture on the event target
 * to match web API for drag scenarios.
 */
import { useRef } from 'react'
import { composeEventHandlers } from '@thestralui/helpers'

type CaptureHost = {
  setPointerCapture?: (id: number) => void
  releasePointerCapture?: (id: number) => void
  hasPointerCapture?: (id: number) => boolean
}

// Fabric's native capture API uses native pointer IDs. This adapter dispatches
// RN touch identifiers instead. Keep the real host (including ref identity)
// and delegate IDs outside the touch stream to its original methods.
const mappedTouches = new WeakMap<CaptureHost, Map<number, boolean>>()

function beginTouch(host: CaptureHost, id: number) {
  let touches = mappedTouches.get(host)
  if (!touches) {
    touches = new Map()
    mappedTouches.set(host, touches)
    const active = touches
    const { setPointerCapture, releasePointerCapture, hasPointerCapture } = host
    host.setPointerCapture = (id) => {
      if (active.has(id)) active.set(id, true)
      else setPointerCapture?.call(host, id)
    }
    host.releasePointerCapture = (id) => {
      if (active.has(id)) active.set(id, false)
      else releasePointerCapture?.call(host, id)
    }
    host.hasPointerCapture = (id) =>
      active.get(id) ?? hasPointerCapture?.call(host, id) ?? false
  }
  if (!touches.has(id)) touches.set(id, false)
}

export function usePointerEvents(props: any, viewProps: any) {
  const {
    onPointerDown,
    onPointerUp,
    onPointerMove,
    onPointerCancel,
    onPointerEnter,
    onPointerLeave,
  } = props

  const hasPointerEvents =
    onPointerDown ||
    onPointerUp ||
    onPointerMove ||
    onPointerCancel ||
    onPointerEnter ||
    onPointerLeave

  // single ref-bag (was three separate useRef slots) — one hook slot per
  // component instead of three. isInside = pointer within bounds (enter/leave),
  // layout = measured bounds.
  const ref = useRef<{
    isInside: boolean
    layout: { width: number; height: number }
  } | null>(null)
  if (!ref.current) {
    ref.current = { isInside: false, layout: { width: 0, height: 0 } }
  }

  if (!hasPointerEvents) return
  const bag = ref.current

  // Older native renderers report the touched child as a numeric tag.
  const targetOf = (e: any) =>
    e.target && typeof e.target === 'object' ? e.target : e.currentTarget

  const createNormalizedEvent = (e: any) => {
    const touch = e.nativeEvent
    const normalized: any = {
      ...e,
      clientX: touch.pageX,
      clientY: touch.pageY,
      pageX: touch.pageX,
      pageY: touch.pageY,
      offsetX: touch.locationX,
      offsetY: touch.locationY,
      pointerType: 'touch' as const,
      pointerId: touch.identifier ?? 0,
      nativeEvent: touch,
      target: targetOf(e),
      currentTarget: e.currentTarget,
    }
    return normalized
  }

  viewProps.onTouchStart = composeEventHandlers(viewProps.onTouchStart, (e: any) => {
    const id = e.nativeEvent.identifier ?? 0
    beginTouch(e.currentTarget, id)
    const target = targetOf(e)
    if (target !== e.currentTarget) beginTouch(target, id)
    onPointerDown?.(createNormalizedEvent(e))
  })

  const endTouch = (e: any) => {
    const id = e.nativeEvent.identifier ?? 0
    mappedTouches.get(e.currentTarget)?.delete(id)
    mappedTouches.get(targetOf(e))?.delete(id)
  }

  viewProps.onTouchEnd = composeEventHandlers(viewProps.onTouchEnd, (e: any) => {
    try {
      onPointerUp?.(createNormalizedEvent(e))
    } finally {
      endTouch(e)
    }
  })

  // pointer move - fires for all moves when captured, otherwise only in bounds
  if (onPointerMove) {
    viewProps.onTouchMove = composeEventHandlers(viewProps.onTouchMove, (e: any) => {
      const { locationX, locationY } = e.nativeEvent
      const { width, height } = bag.layout
      const isInBounds =
        locationX >= 0 && locationX <= width && locationY >= 0 && locationY <= height

      // fire if captured OR in bounds (matches web behavior)
      const id = e.nativeEvent.identifier ?? 0
      if (
        isInBounds ||
        mappedTouches.get(e.currentTarget)?.get(id) ||
        mappedTouches.get(targetOf(e))?.get(id)
      ) {
        onPointerMove(createNormalizedEvent(e))
      }
    })
  }

  viewProps.onTouchCancel = composeEventHandlers(viewProps.onTouchCancel, (e: any) => {
    try {
      onPointerCancel?.(createNormalizedEvent(e))
    } finally {
      endTouch(e)
    }
  })

  // enter/leave and layout tracking
  if (onPointerEnter || onPointerLeave || onPointerMove) {
    // track layout for bounds checking
    viewProps.onLayout = composeEventHandlers(viewProps.onLayout, (e: any) => {
      bag.layout = {
        width: e.nativeEvent.layout.width,
        height: e.nativeEvent.layout.height,
      }
    })
  }

  // enter on touch start if in bounds
  if (onPointerEnter) {
    viewProps.onTouchStart = composeEventHandlers(viewProps.onTouchStart, (e: any) => {
      const { locationX, locationY } = e.nativeEvent
      const { width, height } = bag.layout
      if (locationX >= 0 && locationX <= width && locationY >= 0 && locationY <= height) {
        bag.isInside = true
        onPointerEnter(createNormalizedEvent(e))
      }
    })
  }

  // leave when touch moves outside or ends
  if (onPointerLeave) {
    viewProps.onTouchMove = composeEventHandlers(viewProps.onTouchMove, (e: any) => {
      const { locationX, locationY } = e.nativeEvent
      const { width, height } = bag.layout
      const isInside =
        locationX >= 0 && locationX <= width && locationY >= 0 && locationY <= height
      if (bag.isInside && !isInside) {
        bag.isInside = false
        onPointerLeave(createNormalizedEvent(e))
      }
    })

    viewProps.onTouchEnd = composeEventHandlers(viewProps.onTouchEnd, (e: any) => {
      if (bag.isInside) {
        bag.isInside = false
        onPointerLeave(createNormalizedEvent(e))
      }
    })
  }
}
