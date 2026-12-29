import { firstEnumerableKey } from './firstEnumerableKey'
/**
 * Some parts adapted from react-native-web
 * Copyright (c) Nicolas Gallagher licensed under the MIT license.
 */

// literal "Npx" values (e.g. fontSize="17px"). react native only accepts
// numbers, so parse them there; web keeps the string and outputs it as css.
const pxStringRe = /^-?\d*\.?\d+px$/

export function normalizeValueWithProperty(
  isWeb: boolean,
  unitfulProps: ReadonlySet<string>,
  value: any,
  property = ''
): any {
  if (!isWeb) {
    if (property === 'lineHeight') return value
    if (typeof value === 'string' && pxStringRe.test(value)) {
      return Number.parseFloat(value)
    }
    return value
  }
  if (property !== '' && !unitfulProps.has(property)) return value
  if (typeof value === 'boolean') return value
  if (value && typeof value === 'object') {
    if (typeof value.__getValue === 'function') {
      // resolve Animated.Value objects
      value = value.__getValue()
    } else {
      return value
    }
  }
  let res = value
  if (typeof value === 'number') {
    res = `${value}px`
  } else if (property) {
    res = `${res}`
  }
  return res
}

export function transformsToString(
  transforms: object[],
  normalize: (value: unknown, property: string) => any
) {
  // { scale: 2 } => 'scale(2)'
  // { translateX: 20 } => 'translateX(20px)'
  // { matrix: [1,2,3,4,5,6] } => 'matrix(1,2,3,4,5,6)'
  // { perspective: 1000 } => perspective(1000px)
  let out = ''
  for (const transform of transforms) {
    // each transform object has exactly one key
    const type = firstEnumerableKey(transform)
    if (type !== undefined) {
      const value = (transform as Record<string, unknown>)[type]
      if (out) out += ' '
      out +=
        type === 'matrix' || type === 'matrix3d'
          ? `${type}(${(value as readonly number[]).join(',')})`
          : `${type}(${normalize(value, type)})`
    }
  }
  return out
}
