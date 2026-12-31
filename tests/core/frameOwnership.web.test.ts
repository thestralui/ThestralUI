// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest'
import { afterNextPaint } from '../../packages/platforms/web/src/environment/component-frames'

function clock() {
  let next = 0
  const pending = new Map<number, () => void>()
  return {
    pending,
    requestAnimationFrame(run: () => void) {
      pending.set(++next, run)
      return next
    },
    cancelAnimationFrame(id: number) {
      pending.delete(id)
    },
    paint() {
      const callbacks = [...pending.values()]
      pending.clear()
      for (const run of callbacks) run()
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('canceling an enter frame leaves the same handle on another window alone', () => {
  const first = clock()
  const second = clock()
  vi.stubGlobal('window', first)
  const cancel = afterNextPaint(vi.fn())
  vi.stubGlobal('window', second)
  const other = vi.fn()
  second.requestAnimationFrame(other)
  expect([...first.pending.keys()]).toEqual([1])
  expect([...second.pending.keys()]).toEqual([1])
  cancel()
  expect(first.pending.size).toBe(0)
  second.paint()
  expect(other).toHaveBeenCalledOnce()
})

test('switching windows before the first paint keeps the second frame and cleanup on its owner', () => {
  const first = clock()
  const second = clock()
  const enter = vi.fn()
  vi.stubGlobal('window', first)
  const cancel = afterNextPaint(enter)
  vi.stubGlobal('window', second)
  first.paint()
  expect(enter).not.toHaveBeenCalled()
  expect([...first.pending.keys()]).toEqual([2])
  expect(second.pending.size).toBe(0)
  cancel()
  expect(first.pending.size).toBe(0)
  first.paint()
  second.paint()
  expect(enter).not.toHaveBeenCalled()
})

test('timer paints remain cancelable if hydration installs a new window', () => {
  vi.useFakeTimers()
  const enter = vi.fn()
  const cancel = afterNextPaint(enter)
  const hydrated = clock()
  vi.stubGlobal('window', hydrated)
  vi.advanceTimersToNextTimer()
  expect(enter).not.toHaveBeenCalled()
  expect(hydrated.pending.size).toBe(0)
  cancel()
  vi.runAllTimers()
  expect(enter).not.toHaveBeenCalled()
  afterNextPaint(enter)
  hydrated.paint()
  expect(enter).not.toHaveBeenCalled()
  hydrated.paint()
  expect(enter).toHaveBeenCalledOnce()
})
