import type { PropMappedValue } from '../config/schema'

type StyleOperations<Accumulator> = {
  isWeb: boolean
  stylePropsTransform: object
  createTransformAccumulator: () => Accumulator
  addTransformValue: (accumulator: Accumulator, key: string, value: any) => void
  finalizeTransformAccumulator: (accumulator: Accumulator) => any
  expandStyle: (key: string, value: any) => PropMappedValue
  normalizeValueWithProperty: (value: any, key: string) => any
  transformsToString: (value: object[]) => string
  fixStyles: (style: Record<string, any>) => void
}
/**
 * This is what you want to run before Object.assign() a style onto another.
 * It does the following:
 *   1. Shorthands into longhands, px = paddingHorizontal
 *   2. Expands flex, borderColor and other properties that can expand into sub-parts
 *   3. Preserves original-value provenance across expanded longhands
 */

export function normalizeStyle<TransformAccumulator extends object>(
  operations: StyleOperations<TransformAccumulator>,
  originalValues: Record<string, any> | undefined,
  style: Record<string, any>,
  disableNormalize = false,
  mergeTransforms = false
) {
  const res: Record<string, any> = {}
  const {
    isWeb,
    stylePropsTransform,
    createTransformAccumulator,
    addTransformValue,
    finalizeTransformAccumulator,
    expandStyle,
    normalizeValueWithProperty,
    transformsToString,
    fixStyles,
  } = operations
  let nextOriginalValues: Record<string, any> | undefined
  let transformAccumulator: TransformAccumulator | undefined

  for (let key in style) {
    const prop = style[key]
    if (prop == null) continue
    const originalValue = originalValues?.[key]
    if (mergeTransforms && (key === 'transform' || key in stylePropsTransform)) {
      transformAccumulator ||= createTransformAccumulator()
      addTransformValue(transformAccumulator, key, prop)
      continue
    }
    const value = disableNormalize ? prop : normalizeValueWithProperty(prop, key)
    // expand react-native shorthands
    const out = mergeTransforms ? undefined : expandStyle(key, value)
    if (out) {
      for (const [nextKey, nextValue] of out) {
        res[nextKey] = nextValue
        if (originalValue !== undefined) {
          nextOriginalValues ||= {}
          nextOriginalValues[nextKey] = originalValue
        }
      }
    } else {
      res[key] = value
      if (originalValue !== undefined) {
        nextOriginalValues ||= {}
        nextOriginalValues[key] = originalValue
      }
    }
  }

  if (transformAccumulator) {
    const transform = finalizeTransformAccumulator(transformAccumulator)
    res.transform =
      isWeb && Array.isArray(transform) ? transformsToString(transform) : transform
  }

  fixStyles(res)

  return { style: res, originalValues: nextOriginalValues }
}
