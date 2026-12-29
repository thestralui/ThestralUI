import { expect, test } from 'vitest'
import { parseNativeTransform } from '../../packages/core/src/style/to-native/parseNativeTransform'
test('single translations and skews retain their axis', () => {
  expect(parseNativeTransform('translate(12px) skew(16deg)')).toEqual([
    { translateX: 12 },
    { skewX: '16deg' },
  ])
})
test('matrix expands CSS affine coordinates in column-major order', () => {
  expect(parseNativeTransform('matrix(1, 2, 3, 4, 5, 6)')).toEqual([
    { matrix: [1, 2, 0, 3, 4, 0, 5, 6, 1] },
  ])
})
test('3D translation retains depth in a native transform', () => {
  expect(parseNativeTransform('translate3d(2px, 3px, 4px)')).toEqual([
    { matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 3, 4, 1] },
  ])
  expect(parseNativeTransform('translate3d(2px, 3px, 0) scale(2)')).toEqual([
    { translateX: 2 },
    { translateY: 3 },
    { scale: 2 },
  ])
})
