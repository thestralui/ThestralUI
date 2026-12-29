import { afterEach, expect, test, vi } from 'vitest'
import { startFrameObserver } from '../../../../packages/thestralui/src/setup/components/performance/frames'

afterEach(() => vi.unstubAllGlobals())

function installFrames() {
  const pending = new Map<number, FrameRequestCallback>()
  let nextId = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = nextId++
    pending.set(id, callback)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id))
  return {
    pending,
    tick(timestamp: number) {
      expect(pending.size).toBe(1)
      const [id, callback] = pending.entries().next().value!
      pending.delete(id)
      callback(timestamp)
    },
  }
}

test('reports only missed frame budgets and counts consecutive missed frames', () => {
  const frames = installFrames()
  const report = vi.fn()
  const stop = startFrameObserver(report)
  frames.tick(0)
  frames.tick(17)
  frames.tick(34)
  frames.tick(84)
  expect(report.mock.calls).toEqual([
    [{ kind: 'frame-drop', startTime: 34, duration: 50, droppedFrames: 2 }],
  ])
  stop()
  stop()
  expect(frames.pending.size).toBe(0)
})

test('accepts a 120 Hz budget and allows stopping from the callback', () => {
  const frames = installFrames()
  const report = vi.fn(() => stop())
  const stop = startFrameObserver(report, 1000 / 120)
  frames.tick(0)
  frames.tick(17)
  expect(report.mock.calls).toEqual([
    [{ kind: 'frame-drop', startTime: 0, duration: 17, droppedFrames: 1 }],
  ])
  expect(frames.pending.size).toBe(0)
})

test('pauses in hidden documents and discards the background interval on resume', () => {
  const frames = installFrames()
  const visibility = Object.assign(new EventTarget(), { hidden: true })
  vi.stubGlobal('document', visibility)
  const report = vi.fn()
  const stop = startFrameObserver(report)
  expect(frames.pending.size).toBe(0)
  function setHidden(hidden: boolean) {
    visibility.hidden = hidden
    visibility.dispatchEvent(new Event('visibilitychange'))
  }
  setHidden(false)
  frames.tick(10)
  setHidden(true)
  expect(frames.pending.size).toBe(0)
  setHidden(false)
  frames.tick(50_000)
  frames.tick(50_016)
  expect(report).not.toHaveBeenCalled()
  frames.tick(50_066)
  expect(report).toHaveBeenCalledOnce()
  stop()
  setHidden(false)
  expect(frames.pending.size).toBe(0)
})

test('continues monitoring when the consumer throws', () => {
  const frames = installFrames()
  const report = vi.fn(() => {
    throw new Error('export failed')
  })
  const stop = startFrameObserver(report)
  frames.tick(0)
  frames.tick(50)
  frames.tick(100)
  expect(report).toHaveBeenCalledTimes(2)
  stop()
})

test('rejects invalid budgets before scheduling any frames', () => {
  const frames = installFrames()
  for (const budget of [0, -1, Infinity, NaN]) {
    expect(() => startFrameObserver(vi.fn(), budget)).toThrow(RangeError)
  }
  expect(frames.pending.size).toBe(0)
})

test('is inert without a cancellable animation scheduler', () => {
  const request = vi.fn()
  vi.stubGlobal('requestAnimationFrame', request)
  vi.stubGlobal('cancelAnimationFrame', undefined)
  startFrameObserver(vi.fn())()
  expect(request).not.toHaveBeenCalled()
  vi.stubGlobal('requestAnimationFrame', undefined)
  expect(() => startFrameObserver(vi.fn())()).not.toThrow()
})
