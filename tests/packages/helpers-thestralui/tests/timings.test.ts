import { afterEach, expect, test, vi } from 'vitest'
import {
  logPerformance,
  measureStyle,
  onRenderTiming,
} from '../../../../packages/thestralui/src/setup/components/performance/timings'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

test('preserves React render work and the separate start and commit timestamps', () => {
  const report = vi.fn()
  onRenderTiming(report)('SearchResults', 'nested-update', 3, 12, 100, 119)
  expect(report.mock.calls).toEqual([
    [
      {
        kind: 'render',
        label: 'SearchResults',
        phase: 'nested-update',
        duration: 3,
        startTime: 100,
        commitTime: 119,
      },
    ],
  ])
})

test('times one synchronous style resolution and returns its original result', () => {
  vi.spyOn(performance, 'now').mockReturnValueOnce(5).mockReturnValueOnce(7.5)
  const report = vi.fn()
  const style = { opacity: 0.5 }
  const resolve = vi.fn(() => style)
  expect(measureStyle('Tile', report, resolve)).toBe(style)
  expect(resolve).toHaveBeenCalledTimes(1)
  expect(report.mock.calls).toEqual([
    [
      {
        kind: 'style',
        label: 'Tile',
        startTime: 5,
        duration: 2.5,
      },
    ],
  ])
})

test('a disabled style probe calls only the resolver', () => {
  const now = vi.spyOn(performance, 'now')
  expect(measureStyle('Tile', undefined, () => 42)).toBe(42)
  expect(now).not.toHaveBeenCalled()
})

test('keeps resolving styles when the host has no monotonic clock', () => {
  vi.stubGlobal('performance', undefined)
  const report = vi.fn()
  expect(measureStyle('Tile', report, () => 42)).toBe(42)
  expect(report).not.toHaveBeenCalled()
})

test('isolates sink failures and propagates the original resolver exception', () => {
  const sink = vi.fn(() => {
    throw new Error('unavailable sink')
  })
  expect(measureStyle('Tile', sink, () => 42)).toBe(42)
  expect(() => onRenderTiming(sink)('Tile', 'mount', 1, 1, 0, 1)).not.toThrow()
  const cause = new Error('invalid style')
  expect(() =>
    measureStyle('Tile', sink, () => {
      throw cause
    })
  ).toThrow(cause)
  expect(sink).toHaveBeenCalledTimes(2)
})

test('writes the selected signal to the development log only', () => {
  const log = vi.spyOn(console, 'debug').mockImplementation(() => {})
  const event = { kind: 'style', label: 'Tile', startTime: 4, duration: 1 } as const
  vi.stubEnv('NODE_ENV', 'development')
  logPerformance(event)
  expect(log).toHaveBeenCalledWith('[ThestralUI performance]', event)
  vi.stubEnv('NODE_ENV', 'production')
  logPerformance(event)
  expect(log).toHaveBeenCalledTimes(1)
})
