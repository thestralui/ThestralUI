import type { ViewStyle } from './types/native'
import type { LayoutEvent, ThestralUIComponentStateRef } from './types/types'
import {
  type Bounds,
  scaleToFit,
  radiusKeys,
  nativeCorners,
  cornerExtents,
  hasNativeRadiusDrawing,
  needsNativeRadiusLayout as needsLayout,
  resolveNativeRadii as resolveRadii,
} from '../../../core/src/style/to-native/radii'
export { hasNativeRadiusDrawing }

export function resolveNativeRadii(
  style: ViewStyle,
  bounds: Bounds | undefined,
  rtl: boolean
) {
  return resolveRadii(style, bounds, rtl)
}

export function needsNativeRadiusLayout(style: ViewStyle | null | undefined) {
  return process.env.THESTRALUI_TARGET !== 'web' && needsLayout(style)
}

type RadiusState = ThestralUIComponentStateRef & { radiusBounds?: Bounds }

export function fitNativeBorder(
  props: Record<string, any>,
  style: ViewStyle | null | undefined,
  state: RadiusState,
  systemRTL: boolean
) {
  if (process.env.THESTRALUI_TARGET === 'web') return style
  let extents: Bounds | undefined
  if (style && hasNativeRadiusDrawing(style as Record<string, unknown>)) {
    const rtl = style.direction === 'rtl' || (style.direction !== 'ltr' && systemRTL)
    extents = cornerExtents(nativeCorners(style, rtl))
  }
  const onLayout = props.onLayout
  if (!extents && !state.radiusBounds && !onLayout) return style
  const width = state.radiusBounds?.width ?? style?.width
  const height = state.radiusBounds?.height ?? style?.height
  const scale =
    extents && typeof width === 'number' && typeof height === 'number'
      ? scaleToFit(extents, width, height)
      : 1
  props.onLayout = (event: LayoutEvent) => {
    if (state.layoutDisconnected) return
    const { width, height } = event.nativeEvent.layout
    if (
      Number.isFinite(width) &&
      Number.isFinite(height) &&
      (width !== state.radiusBounds?.width || height !== state.radiusBounds?.height)
    ) {
      state.radiusBounds = { width, height }
      if (extents && scaleToFit(extents, width, height) !== scale) {
        state.setState?.((previous) => ({ ...previous }))
      }
    }
    onLayout?.(event)
  }
  if (!style || scale === 1) return style
  // Preserve logical corner names so inherited Yoga direction still places them.
  const fitted = { ...style }
  for (const key of radiusKeys) {
    const radius = style[key]
    if (typeof radius === 'number') fitted[key] = radius * scale
  }
  props.style = fitted
  return fitted
}
