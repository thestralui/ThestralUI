import { expect, test } from 'vitest'

import { createCSSVariable } from '../core/src'
import { variableToString } from '../web/src/createVariable'

test('name with .', () => {
  expect(createCSSVariable('yellow.10')).toBe('var(--yellow--10)')
})

test('string conversion preserves a zero literal and omits only missing values', () => {
  expect(variableToString(0)).toBe('0')
  expect(variableToString(null)).toBe('')
  expect(variableToString(undefined)).toBe('')
})
