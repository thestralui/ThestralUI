process.env.THESTRALUI_TARGET = 'web'
import { expect, test } from 'vitest'
import { normalizeValueWithProperty } from '@thestralui/ui/styling/normalizeValueWithProperty'

test('web keeps "Npx" font size as a css string', () => {
  expect(normalizeValueWithProperty('17px', 'fontSize')).toBe('17px')
  expect(normalizeValueWithProperty(17, 'fontSize')).toBe('17px')
})
