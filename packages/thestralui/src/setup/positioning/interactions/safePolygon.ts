'use client'

import type { HandleCloseFn, SafePolygonOptions } from './types'
import {
  contains,
  getTarget,
  measurePopup,
  debugDrawPolygon,
  debugClear,
} from '@thestralui/web/overlay/floating'

import {
  isInside,
  isPointInPolygon,
  placementPolygons,
  type Point,
  type Side,
} from '@thestralui/core/geometry/placement'

// generates a safe polygon area that the user can traverse without closing the
// floating element once leaving the reference element.
// ported from @floating-ui/react with full polygon geometry.
//
// the returned HandleCloseFn is a closure factory: called once on mouseleave
// with the leave position (x, y), it returns a handler that runs on each
// subsequent document mousemove. the original leave position is baked into
// the closure so the polygon anchor stays fixed.
//
// unlike @floating-ui/react, we do NOT add a documentElement mouseleave
// listener, which fixes the window-blur-closing-popover bug.
export function safePolygon(options: SafePolygonOptions = {}): HandleCloseFn {
  const { buffer = 0.5, blockPointerEvents = false, __debug = false } = options

  let hasLanded = false

  // called once on mouseleave. x, y = cursor position when leaving.
  // returns the mousemove handler that checks each subsequent position
  // against the polygon anchored at (x, y).
  const fn: HandleCloseFn = ({ x, y, placement, elements, onClose }) => {
    // reset on each new handler creation — each leave starts a fresh session
    hasLanded = false

    return function onMouseMove(event: MouseEvent) {
      const domReference = elements.domReference ?? elements.reference

      if (
        !domReference ||
        !elements.floating ||
        placement == null ||
        x == null ||
        y == null
      ) {
        return
      }

      const { clientX, clientY } = event
      const clientPoint: Point = [clientX, clientY]
      const target = getTarget(event) as Element | null
      const isLeave = event.type === 'mouseleave'
      const isOverFloatingEl = contains(elements.floating, target)
      const isOverReferenceEl = contains(domReference, target)
      const { refRect, rect } = measurePopup(domReference, elements.floating)
      const side = placement.split('-')[0] as Side

      const isOverReferenceRect = isInside(clientPoint, refRect)

      if (isOverFloatingEl) {
        hasLanded = true

        if (!isLeave) {
          return
        }
      }

      if (isOverReferenceEl) {
        hasLanded = false
      }

      if (isOverReferenceEl && !isLeave) {
        hasLanded = true
        return
      }

      // cursor in reference bounding box but outside DOM element (rounded corners)
      if (!isOverReferenceEl && isOverReferenceRect && !isLeave) {
        return
      }

      // prevent overlapping floating element from being stuck in an open-close
      // loop: https://github.com/floating-ui/floating-ui/issues/1910
      if (
        isLeave &&
        event.relatedTarget &&
        contains(elements.floating, event.relatedTarget as Element)
      ) {
        return
      }

      const polygons = placementPolygons([x, y], side, refRect, rect, buffer)
      if (!polygons) return onClose()
      const { poly, rectPoly } = polygons

      if (__debug) {
        debugDrawPolygon(elements.floating.ownerDocument, poly, rectPoly, clientPoint, [
          x,
          y,
        ])
      }

      if (isPointInPolygon(clientPoint, rectPoly)) {
        return
      }

      if (hasLanded && !isOverReferenceRect) {
        if (__debug) debugClear(elements.floating.ownerDocument)
        return onClose()
      }

      // polygon check first — inside polygon = safe.
      // the polygon geometry itself limits the safe zone to valid cursor
      // paths toward the floating element, so no timeout is needed here.
      // a previous 40ms requireIntent timeout caused premature closures
      // during natural mouse pauses (humans routinely pause >40ms while
      // moving diagonally from trigger to content).
      if (isPointInPolygon(clientPoint, poly)) {
        return
      }

      // outside polygon — close
      if (__debug) debugClear(elements.floating.ownerDocument)
      onClose()
    }
  }

  fn.__options = {
    blockPointerEvents,
  }

  return fn
}
