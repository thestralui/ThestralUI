import { beforeAll, expect, test } from 'vitest'
import { createThestralUI } from '../createThestralUI'
import { getShorthandValue } from './getShorthandValue'

beforeAll(() => {
  createThestralUI({
    shorthands: { p: 'padding', fw: 'fontWeight' },
    themes: { light: {} },
    tokens: { color: {}, radius: {}, size: {}, space: {}, zIndex: {} },
  })
})

test('a supplied longhand wins even when its value is falsy', () => {
  expect(getShorthandValue({ padding: 0, p: 8 }, 'padding')).toBe(0)
  expect(getShorthandValue({ fontWeight: '', fw: 'bold' }, 'fontWeight')).toBe('')
  expect(getShorthandValue({ disabled: false }, 'disabled')).toBe(false)
})

test('a missing or nullish longhand falls back to its configured shorthand', () => {
  expect(getShorthandValue({ fw: 'bold' }, 'fontWeight')).toBe('bold')
  expect(getShorthandValue({ padding: null, p: 0 }, 'padding')).toBe(0)
  expect(getShorthandValue({ padding: undefined, p: 8 }, 'padding')).toBe(8)
  expect(getShorthandValue({ p: 8 }, 'fontWeight')).toBeUndefined()
  expect(getShorthandValue({ p: 8 }, 'unmapped')).toBeUndefined()
})
