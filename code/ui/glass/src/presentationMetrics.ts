import { isAndroid } from '@thestralui/constants'

/** The smallest interactive side, independent of the painted control face. */
export const minimumControlSize = isAndroid ? 48 : 44

// A compact face paints its border inside. Reserve the stroke itself and
// one more stroke of clear material when Android enlarges the label.
export function compactOutlineInset(stroke: number) {
  return stroke * 2
}

// Android's reader needs room for its outline and a gap outside the face.
const readerOutline = 4
const readerGap = 2
export const compactMenuTitleInset = readerOutline + readerGap

// Fabric rounds nested origins and viewport edges independently. At a
// fractional Android density a nominal 48 dp target can lose a physical pixel.
export function nestedControlInset(density: number) {
  const pixel = 1 / density
  return isAndroid && !Number.isInteger(density) && Number.isFinite(pixel) && pixel > 0
    ? pixel
    : 0
}

/** Minimum side for a nested hit target, in logical units at this display density. */
export function minimumNestedControlSize(
  density: number,
  host: 'control' | 'list-cell' = 'control'
) {
  const size = minimumControlSize + nestedControlInset(density)
  // A virtualized cell and its separator can each round independently of the
  // mirrored viewport. Keep the cell minimum on a whole layout unit.
  return host === 'list-cell' ? Math.ceil(size) : size
}

/** Use this inset for text padding and its negative margin. Android floors
 * native text padding but rounds the frame, which can move RTL text twice. */
export function getMaterialTextFocusInset(size: number, density: number) {
  if (!isAndroid || !(density > 0) || !(size > 0)) return size
  const pixels = Math.ceil(size * density)
  const inset = pixels / density
  if (!Number.isFinite(inset)) return size
  // Yoga uses floats. At densities such as 410 dpi the division can land
  // just below the pixel boundary, so advance one float step if needed.
  return Math.fround(Math.fround(inset) * density) < pixels
    ? inset * (1 + 2 ** -23)
    : inset
}

// System corner sizes also serve builds using older or sparse radius scales.
export const presentationCorners = {
  button: 8,
  roundedRectangle: 12,
  capsule: 9999,
  dialog: 16,
  material: 28,
} as const
