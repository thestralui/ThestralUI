import { isAndroid } from '@thestralui/constants'

// Android measures a fixed media dimension in integer pixels before placing it.
// Yoga normally rounds the leading and trailing edges separately. In a centered
// frame that can change the image scale or gradient coordinates by a whole row.
// Split the measured extent as Android Gravity.CENTER does (spare pixel last).
export function androidMediaSize(value: unknown, frame: Record<string, unknown>) {
  if (!isAndroid || typeof value !== 'number' || !Number.isInteger(value) || value <= 0)
    return
  // Even a zero inset replaces Yoga's implicit alignment for absolute children.
  // Leave authored positioning and opaque style lists entirely to Yoga.
  const style = frame.style
  if (
    frame.position != null ||
    frame.pos != null ||
    (style != null &&
      (typeof style !== 'object' ||
        Array.isArray(style) ||
        'position' in style ||
        'pos' in style))
  )
    return
  const { PixelRatio } = require('react-native') as typeof import('react-native')
  const density = PixelRatio?.get?.() ?? 1
  const pixels = Math.round(value * density)
  if (!pixels || pixels === value * density) return
  return {
    size: pixels / density,
    origin: (Math.floor(-pixels / 2) + pixels / 2) / density,
  }
}
