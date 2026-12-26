import { act, render, renderHook } from '@testing-library/react'
import { useConstant } from '@thestralui/use-constant'
import { useDebounce, useDebounceValue } from '@thestralui/use-debounce'
import { useGet } from '@thestralui/use-event'
import { StrictMode, Suspense, startTransition, useLayoutEffect } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.useRealTimers()
})

test('useConstant initializes once per strict mount, including undefined and functions', () => {
  const value = vi.fn()
  const getFunction = vi.fn(() => value)
  const getNothing = vi.fn(() => undefined)
  const view = renderHook(() => [useConstant(getFunction), useConstant(getNothing)], {
    wrapper: StrictMode,
  })
  view.rerender()
  expect(view.result.current).toEqual([value, undefined])
  expect(getFunction).toHaveBeenCalledTimes(1)
  expect(getNothing).toHaveBeenCalledTimes(1)
  expect(value).not.toHaveBeenCalled()
  view.unmount()
})

test('useGet keeps its forwarding mode and invokes the latest committed callback', () => {
  const first = vi.fn()
  const next = vi.fn()
  const view = renderHook(({ fn, forward }) => useGet(fn, undefined, forward), {
    initialProps: { fn: first, forward: true },
  })
  const call = view.result.current
  call()
  view.rerender({ fn: next, forward: false })
  expect(view.result.current).toBe(call)
  call()
  expect(first).toHaveBeenCalledTimes(1)
  expect(next).toHaveBeenCalledTimes(1)
  view.unmount()
})

test('debounced callback identity follows the explicit mount keys and leading flag', () => {
  vi.useFakeTimers()
  const first = vi.fn()
  const next = vi.fn()
  const view = renderHook(
    ({ fn, keys, leading }) => useDebounce(fn, 20, { leading }, keys),
    { initialProps: { fn: first, keys: [1], leading: false } }
  )
  const callback = view.result.current
  view.rerender({ fn: next, keys: [1], leading: false })
  expect(view.result.current).toBe(callback)
  callback()
  vi.advanceTimersByTime(20)
  expect(first).toHaveBeenCalledTimes(1)
  view.rerender({ fn: next, keys: [1, 2], leading: false })
  const changed = view.result.current
  expect(changed).not.toBe(callback)
  view.rerender({ fn: next, keys: [1, 2], leading: true })
  expect(view.result.current).not.toBe(changed)
  view.result.current()
  expect(next).toHaveBeenCalledTimes(1)
  view.unmount()
})

test('a suspended update cannot steal cancellation from the mounted timer', () => {
  vi.useFakeTimers()
  const committed = vi.fn()
  const pending = vi.fn()
  const never = new Promise(() => {})
  function Probe({ suspend }: { suspend: boolean }) {
    const call = useDebounce(suspend ? pending : committed, 10)
    useLayoutEffect(() => {
      call()
    }, [call])
    if (suspend) throw never
    return <span>mounted</span>
  }
  const tree = (suspend: boolean) => (
    <Suspense fallback="pending">
      <Probe suspend={suspend} />
    </Suspense>
  )
  const view = render(tree(false))
  act(() => {
    startTransition(() => view.rerender(tree(true)))
  })
  expect(view.container.textContent).toBe('mounted')
  view.unmount()
  vi.advanceTimersByTime(10)
  expect(committed).not.toHaveBeenCalled()
  expect(pending).not.toHaveBeenCalled()
})

test('a delay change only affects the next debounced value', () => {
  vi.useFakeTimers()
  const view = renderHook(({ value, wait }) => useDebounceValue(value, wait), {
    initialProps: { value: 'first', wait: 20 },
  })
  view.rerender({ value: 'second', wait: 20 })
  act(() => {
    vi.advanceTimersByTime(10)
  })
  view.rerender({ value: 'second', wait: 100 })
  act(() => {
    vi.advanceTimersByTime(10)
  })
  expect(view.result.current).toBe('second')
  view.rerender({ value: 'third', wait: 100 })
  act(() => {
    vi.advanceTimersByTime(99)
  })
  expect(view.result.current).toBe('second')
  act(() => {
    vi.advanceTimersByTime(1)
  })
  expect(view.result.current).toBe('third')
  view.unmount()
})
