import { composeRefs } from '@thestralui/compose-refs'
import { isStylePiece } from '../style'
import { mergeHitSlop } from './pressTarget'

const isEventHandler = /^on[A-Z]/

function appendWebStyle(merged: Record<string, unknown>, style: unknown) {
  if (Array.isArray(style)) {
    for (const part of style) appendWebStyle(merged, part)
  } else if (style && typeof style === 'object') {
    Object.assign(merged, style)
  }
}

/**
 * Merges props with special handling for style, className, ref, and event handlers.
 * Used by Slot and render prop implementations.
 *
 * @param base - Base props (typically from parent/slot)
 * @param overlay - Props to merge on top (typically from child/element)
 * @returns Merged props object (mutates and returns base for perf)
 */
export function mergeSlotStyleProps(
  base: Record<string, any>,
  overlay: Record<string, any>
): Record<string, any> {
  return mergeHostProps(base, overlay, true)
}

// A JSX render target supplies the base props, while a Slot target supplies
// the overlay. The target always receives the event before the owner.
export function mergeHostProps(
  base: Record<string, any>,
  overlay: Record<string, any>,
  targetIsOverlay: boolean
): Record<string, any> {
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    overlay.accessibilityRole != null &&
    overlay.role == null
  ) {
    delete base.role
  }
  for (const key in overlay) {
    const baseVal = base[key]
    const overlayVal = overlay[key]

    // A render callback can spread the supplied props back onto its target.
    // Those values already belong to the owner and must be composed only once.
    if (overlayVal === undefined || (!targetIsOverlay && baseVal === overlayVal)) continue

    if (process.env.THESTRALUI_TARGET === 'web' && baseVal && overlayVal) {
      // References outside a slot point at the owner's id, even when
      // the child supplied its own. Descriptions can refer to both.
      if (targetIsOverlay && key === 'id') continue
      if (key === 'aria-describedby') {
        base[key] = [...new Set((baseVal + ' ' + overlayVal).trim().split(/\s+/))].join(
          ' '
        )
        continue
      }
    }
    if (key === 'style') {
      if (baseVal == null || overlayVal == null) {
        base.style = overlayVal ?? baseVal
      } else if (
        process.env.THESTRALUI_TARGET === 'native' &&
        (typeof baseVal === 'function' || typeof overlayVal === 'function')
      ) {
        base.style = (state: unknown) => [
          typeof baseVal === 'function' ? baseVal(state) : baseVal,
          typeof overlayVal === 'function' ? overlayVal(state) : overlayVal,
        ]
      } else if (
        isStylePiece(baseVal) ||
        isStylePiece(overlayVal) ||
        Array.isArray(baseVal) ||
        Array.isArray(overlayVal) ||
        (process.env.THESTRALUI_TARGET === 'native' &&
          (typeof baseVal === 'number' || typeof overlayVal === 'number'))
      ) {
        base.style = [baseVal, overlayVal]
      } else {
        base.style = { ...baseVal, ...overlayVal }
      }
    } else if (
      process.env.THESTRALUI_TARGET === 'native' &&
      key === 'hitSlop' &&
      baseVal != null
    ) {
      base.hitSlop =
        overlayVal === 0 && overlay.pressRetentionOffset === 0
          ? 0
          : mergeHitSlop(baseVal, overlayVal)
    } else if (
      (key === 'accessibilityState' || key === 'accessibilityValue') &&
      baseVal &&
      overlayVal
    ) {
      base[key] = { ...baseVal, ...overlayVal }
    } else if (key === 'className') {
      base.className =
        baseVal && overlayVal ? `${baseVal} ${overlayVal}` : overlayVal || baseVal
    } else if (key === 'ref') {
      base.ref =
        baseVal && overlayVal ? composeRefs(baseVal, overlayVal) : overlayVal || baseVal
    } else if (
      isEventHandler.test(key) &&
      typeof baseVal === 'function' &&
      typeof overlayVal === 'function'
    ) {
      const first = targetIsOverlay ? overlayVal : baseVal
      const second = targetIsOverlay ? baseVal : overlayVal
      base[key] = (...args: unknown[]) => {
        const result = first(...args)
        if (key === 'onResponderTerminationRequest')
          return second(...args) !== false && result !== false
        if (
          /^on(?:Start|Move|Scroll|SelectionChange)ShouldSetResponder(?:Capture)?$/.test(
            key
          )
        ) {
          return Boolean(second(...args) || result)
        }
        const event = args[0]
        if (
          event &&
          typeof event === 'object' &&
          ('preventDefault' in event || 'nativeEvent' in event) &&
          (('defaultPrevented' in event && event.defaultPrevented) ||
            ('isCanceled' in event && event.isCanceled))
        )
          return result
        return second(...args)
      }
    } else {
      // overlay wins for regular props
      base[key] = overlayVal
    }
  }

  // DOM style takes one object. Preserve native arrays and numeric style IDs.
  if (process.env.THESTRALUI_TARGET === 'web' && Array.isArray(base.style)) {
    const style = {}
    appendWebStyle(style, base.style)
    base.style = style
  }
  return base
}
