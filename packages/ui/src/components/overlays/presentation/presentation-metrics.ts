import { isAndroid } from '../../../runtime/environment'

import { controlMetrics } from '../../../../../core/src/geometry/hit-area'
export const {
  minimumControlSize,
  compactOutlineInset,
  compactMenuTitleInset,
  nestedControlInset,
  minimumNestedControlSize,
  getMaterialTextFocusInset,
} = controlMetrics(isAndroid)

// System corner sizes also serve builds using older or sparse radius scales.
export const presentationCorners = {
  button: 8,
  roundedRectangle: 12,
  capsule: 9999,
  dialog: 16,
  material: 28,
} as const
