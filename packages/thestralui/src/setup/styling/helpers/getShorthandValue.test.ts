import { beforeAll, expect, test } from 'vitest'
import { createThestralUI } from '../../../entries/styling'
import { getExpandedShorthand } from '@thestralui/ui/styling/getExpandedShorthands'

beforeAll(() => {
  createThestralUI({
    shorthands: { p: 'padding', fw: 'fontWeight' },
    themes: { light: {} },
    tokens: { color: {}, radius: {}, size: {}, space: {}, zIndex: {} },
  })
})

test('a supplied longhand wins even when its value is falsy', () => {
  expect(getExpandedShorthand('padding', { padding: 0, p: 8 })).toBe(0)
  expect(getExpandedShorthand('fontWeight', { fontWeight: '', fw: 'bold' })).toBe('')
  expect(getExpandedShorthand('disabled', { disabled: false })).toBe(false)
})

test('a missing or nullish longhand falls back to its configured shorthand', () => {
  expect(getExpandedShorthand('fontWeight', { fw: 'bold' })).toBe('bold')
  expect(getExpandedShorthand('padding', { padding: null, p: 0 })).toBe(0)
  expect(getExpandedShorthand('padding', { padding: undefined, p: 8 })).toBe(8)
  expect(getExpandedShorthand('fontWeight', { p: 8 })).toBeUndefined()
  expect(getExpandedShorthand('unmapped', { p: 8 })).toBeUndefined()
})
