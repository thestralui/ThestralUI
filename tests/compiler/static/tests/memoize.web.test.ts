import { expect, test, vi } from 'vitest'
import { memoize } from '../../../../devtools/compiler/static/src/helpers/memoize'

test('memoize validates both callbacks and caches undefined by the first argument', () => {
  expect(() => memoize()).toThrow(TypeError)
  expect(() => memoize(() => 1, false)).toThrow(TypeError)
  const run = vi.fn(() => undefined)
  const cached = memoize(run)
  const key = {}
  expect(cached(key, 1)).toBeUndefined()
  expect(cached(key, 2)).toBeUndefined()
  expect(run).toHaveBeenCalledTimes(1)
  cached.cache.delete(key)
  cached(key, 3)
  expect(run).toHaveBeenCalledTimes(2)
})

test('memoize forwards the receiver and arguments to the resolver and callback', () => {
  function sum(this: { base: number }, left: number, right: number) {
    return this.base + left + right
  }
  const run = vi.fn(sum)
  const cached = memoize(run, sum)
  expect(cached.call({ base: 2 }, 3, 4)).toBe(9)
  expect(cached.call({ base: 3 }, 2, 4)).toBe(9)
  expect(cached.call({ base: 3 }, 2, 5)).toBe(10)
  expect(run).toHaveBeenCalledTimes(2)
})
