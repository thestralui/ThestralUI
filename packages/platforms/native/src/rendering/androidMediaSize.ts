import { isAndroid } from '../environment/constants'
import { mediaSize } from '../../../../core/src/geometry/media-size'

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
  return mediaSize(value, density)
}
