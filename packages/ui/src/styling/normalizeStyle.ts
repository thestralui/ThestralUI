import { isWeb } from '../runtime/environment'
import { stylePropsTransform } from './helpers'
import {
  addTransformValue,
  createTransformAccumulator,
  finalizeTransformAccumulator,
} from '../runtime/grammar'
import { expandStyle } from './expandStyle'
import { fixStyles } from './expandStyles'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'
import { styleOriginalValues } from '../runtime/styleOriginalValues'
import { transformsToString } from './transformsToString'
import { normalizeStyle as normalize } from '../../../core/src/style/expand/normalizeStyle'

const operations = {
  isWeb,
  stylePropsTransform,
  createTransformAccumulator,
  addTransformValue,
  finalizeTransformAccumulator,
  expandStyle,
  normalizeValueWithProperty,
  transformsToString,
  fixStyles,
}

export function normalizeStyle(
  style: Record<string, any>,
  disableNormalize = false,
  mergeTransforms = false
) {
  const result = normalize(
    operations,
    styleOriginalValues().get(style),
    style,
    disableNormalize,
    mergeTransforms
  )
  if (result.originalValues)
    styleOriginalValues().set(result.style, result.originalValues)
  return result.style
}
