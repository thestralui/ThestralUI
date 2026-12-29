import { expect, test } from 'vitest'

import { createCSSVariable } from '../../packages/thestralui/src/entries/styling'
import { variableToString } from '@thestralui/ui/styling/createVariable'

test('name with .', () => {
  expect(createCSSVariable('yellow.10')).toBe('var(--yellow--10)')
})

test('string conversion preserves a zero literal and omits only missing values', () => {
  expect(variableToString(0)).toBe('0')
  expect(variableToString(null)).toBe('')
  expect(variableToString(undefined)).toBe('')
})
