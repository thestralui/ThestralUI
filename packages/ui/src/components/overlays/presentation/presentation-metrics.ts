import { isAndroid } from '../../../runtime/environment'
import {
  minimumControlSide,
  nestedInset,
  minimumNestedSide,
  materialTextInset,
} from '../../../../../core/src/geometry/hit-area'

export {
  compactOutlineInset,
  compactMenuTitleInset,
} from '../../../../../core/src/geometry/hit-area'

export const minimumControlSize = minimumControlSide(isAndroid)
export function nestedControlInset(density: number) {
  return nestedInset(isAndroid, density)
}
export function minimumNestedControlSize(
  density: number,
  host: 'control' | 'list-cell' = 'control'
) {
  return minimumNestedSide(isAndroid, density, host)
}
export function getMaterialTextFocusInset(size: number, density: number) {
  return materialTextInset(isAndroid, size, density)
}

// System corner sizes also serve builds using older or sparse radius scales.
export const presentationCorners = {
  button: 8,
  roundedRectangle: 12,
  capsule: 9999,
  dialog: 16,
  material: 28,
} as const
