// @vitest-environment happy-dom
import { cleanup, render, renderHook } from '@testing-library/react'
import { createThestralUI, style, ThestralUIProvider, useStyle } from 'thestralui/styling'
import { createElement, Profiler, Suspense, type PropsWithChildren } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { onRenderTiming } from '../../../../packages/thestralui/src/setup/components/performance/timings'
import { useMeasuredStyle } from '@thestralui/ui/performance/useMeasuredStyle'

const config = createThestralUI({
  themes: { light: { color: 'red' } },
  tokens: { color: { accent: 'red' } },
  settings: { disableSSR: true },
})
const piece = style({ color: '$accent' })

function Provider({ children }: PropsWithChildren) {
  return createElement(ThestralUIProvider, { config, defaultTheme: 'light' }, children)
}

afterEach(cleanup)

test('a React Profiler emits mount and update timings for the selected subtree', () => {
  const report = vi.fn()
  const onRender = onRenderTiming(report)
  const subtree = (value: string) =>
    createElement(Profiler, { id: 'card', onRender }, createElement('span', null, value))
  const view = render(subtree('first'))
  view.rerender(subtree('second'))
  expect(view.getByText('second')).toBeTruthy()
  view.unmount()

  expect(report.mock.calls.map(([event]) => [event.label, event.phase])).toEqual([
    ['card', 'mount'],
    ['card', 'update'],
  ])
  for (const [event] of report.mock.calls) {
    expect(event.kind).toBe('render')
    expect(event.duration).toBeGreaterThanOrEqual(0)
    expect(event.commitTime).toBeGreaterThanOrEqual(event.startTime)
  }
})

test('preserves style output and delivers one sample after each observed commit', () => {
  const onMeasure = vi.fn()
  const { result, rerender } = renderHook(
    ({ enabled, present }) => {
      const selected = present ? piece : null
      return {
        measured: useMeasuredStyle(selected, 'card', enabled ? onMeasure : undefined),
        expected: useStyle(selected),
      }
    },
    {
      wrapper: Provider,
      reactStrictMode: true,
      initialProps: { enabled: true, present: true },
    }
  )
  expect(result.current.measured).toEqual(result.current.expected)
  expect(onMeasure).toHaveBeenCalledExactlyOnceWith({
    kind: 'style',
    label: 'card',
    startTime: expect.any(Number),
    duration: expect.any(Number),
  })
  expect(onMeasure.mock.calls[0][0].duration).toBeGreaterThanOrEqual(0)

  rerender({ enabled: false, present: true })
  expect(result.current.measured).toEqual(result.current.expected)
  expect(onMeasure).toHaveBeenCalledOnce()
  rerender({ enabled: true, present: true })
  expect(onMeasure).toHaveBeenCalledTimes(2)
  rerender({ enabled: true, present: false })
  expect(result.current.measured).toBeUndefined()
  expect(onMeasure).toHaveBeenCalledTimes(2)
})

test('sends no style samples for server or suspended renders', () => {
  const onMeasure = vi.fn()
  const pending = new Promise<void>(() => {})
  function Sample({ suspend }: { suspend?: boolean }) {
    useMeasuredStyle(piece, 'card', onMeasure)
    if (suspend) throw pending
    return null
  }

  renderToString(createElement(Provider, null, createElement(Sample, {})))
  expect(onMeasure).not.toHaveBeenCalled()
  const view = render(
    createElement(
      Suspense,
      { fallback: 'loading' },
      createElement(Sample, { suspend: true })
    ),
    { wrapper: Provider }
  )
  expect(view.getByText('loading')).toBeTruthy()
  expect(onMeasure).not.toHaveBeenCalled()
})
