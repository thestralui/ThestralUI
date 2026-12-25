import { expect, test } from 'bun:test'
import { measureTitle } from '../src/usecases/measureTitle'

const wrapped = { x: 2, y: 0, width: 82, height: 40, text: 'أجريتها ' }
const last = { x: 8, y: 40, width: 44, height: 40, text: 'على' }

test('counts the right edge of a soft wrap after removing the measured Android space', () => {
  expect(measureTitle([wrapped, last], 7)).toEqual({
    left: 2,
    right: 77,
    height: 80,
    rendered: 'أجريتهاعلى',
  })
  // A real overrun in the first line must still fail an 80 dp frame.
  expect(measureTitle([{ ...wrapped, width: 90 }, last], 7).right).toBe(85)
})

test('keeps the full advance on iOS, at hard breaks and on the final line', () => {
  expect(measureTitle([wrapped, last], 0).right).toBe(84)
  expect(measureTitle([{ ...wrapped, text: 'أجريتها\n' }, last], 7).right).toBe(84)
  expect(measureTitle([wrapped], 7).right).toBe(84)
})
