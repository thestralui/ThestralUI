import { isWeb } from '@thestralui/constants'
import { stylePropsTransform } from '@thestralui/helpers'
import {
  addTransformValue,
  createTransformAccumulator,
  finalizeTransformAccumulator,
} from '@thestralui/style-grammar/runtime'
import { expandStyle } from './expandStyle'
import { fixStyles } from './expandStyles'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'
import { styleOriginalValues } from './styleOriginalValues'
import { transformsToString } from './transformsToString'
import { normalizeStyle as normalize } from './normalizeStyleRules'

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
    styleOriginalValues.get(style),
    style,
    disableNormalize,
    mergeTransforms
  )
  if (result.originalValues) styleOriginalValues.set(result.style, result.originalValues)
  return result.style
}
