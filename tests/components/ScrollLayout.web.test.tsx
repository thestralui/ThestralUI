import { Activity } from 'react'
import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { ScrollView } from '@thestralui/ui/components/layout/scroll-view/index'
import { act, fireEvent, render } from '@testing-library/react'
import { XStack } from 'thestralui'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('nested native style arrays preserve precedence on a styled DOM host', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <XStack
        testID="row"
        style={[null, [{ opacity: 0.2 }, [false, { opacity: 0.5 }]], { height: 20 }]}
      />
    </ThestralUIProvider>
  )
  expect(page.getByTestId('row')).toHaveStyle({ opacity: '0.5', height: '20px' })
})

test('enabled scrollports take keyboard focus and preserve an explicit opt-out', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ScrollView testID="scroll" />
      <ScrollView testID="off" scrollEnabled={false} />
      <ScrollView testID="manual" tabIndex={-1} />
    </ThestralUIProvider>
  )
  const scroll = page.getByTestId('scroll')
  expect(scroll.tabIndex).toBe(0)
  scroll.focus()
  expect(document.activeElement).toBe(scroll)
  expect(page.getByTestId('off').tabIndex).toBe(-1)
  expect(page.getByTestId('manual').tabIndex).toBe(-1)
})

test('the base stylesheet keeps a press target focus indicator inside clipped bounds', () => {
  expect(config.getCSS()).toMatch(
    /:where\([^{}]*\.t_press_target[^{}]*\):focus-visible\s*\{\s*outline-offset:\s*-2px;\s*\}/
  )
})

test('horizontal scrollToEnd follows the current writing direction', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ScrollView testID="rail" horizontal />
    </ThestralUIProvider>
  )
  const rail = page.getByTestId('rail') as HTMLElement & {
    scrollToEnd(options: { animated: boolean }): void
  }
  Object.defineProperty(rail, 'scrollWidth', { value: 600 })
  rail.scroll = vi.fn()
  for (const [dir, left] of [
    ['ltr', 600],
    ['rtl', -600],
  ] as const) {
    rail.style.direction = dir
    rail.scrollToEnd({ animated: false })
    expect(rail.scroll).toHaveBeenLastCalledWith({ left, top: 0, behavior: 'auto' })
  }
})

test('trailing scroll events follow the current listener and stop on unmount', () => {
  vi.useFakeTimers()
  const first = vi.fn()
  const next = vi.fn()
  const view = (onScroll: () => void) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <ScrollView testID="results" onScroll={onScroll} />
    </ThestralUIProvider>
  )
  const page = render(view(first))
  try {
    const scroller = page.getByTestId('results')
    fireEvent.scroll(scroller)
    expect(first).toHaveBeenCalledTimes(1)
    page.rerender(view(next))
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(next).toHaveBeenCalledTimes(1)
    expect(first).toHaveBeenCalledTimes(1)
    fireEvent.scroll(scroller)
    expect(next).toHaveBeenCalledTimes(2)
    page.unmount()
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(next).toHaveBeenCalledTimes(2)
  } finally {
    vi.useRealTimers()
  }
})

test('scroll tracking restarts on reveal and runs only with a consumer', () => {
  vi.useFakeTimers()
  const listener = vi.fn()
  const route = (hidden: boolean, onScroll?: () => void) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={hidden ? 'hidden' : 'visible'}>
        <ScrollView testID="results" onScroll={onScroll} />
      </Activity>
    </ThestralUIProvider>
  )
  const page = render(route(false, listener))
  try {
    const host = page.getByTestId('results')
    fireEvent.scroll(host)
    expect(listener).toHaveBeenCalledTimes(1)
    page.rerender(route(true, listener))
    act(() => vi.advanceTimersByTime(200))
    expect(listener).toHaveBeenCalledTimes(1)
    page.rerender(route(false, listener))
    fireEvent.scroll(host)
    expect(listener).toHaveBeenCalledTimes(2)
    act(() => vi.advanceTimersByTime(100))
    page.rerender(route(false))
    const count = vi.getTimerCount()
    fireEvent.scroll(host)
    expect(vi.getTimerCount()).toBe(count)
  } finally {
    page.unmount()
    vi.useRealTimers()
  }
})

test('a compact horizontal rail opts out of the default scrollport growth', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <ScrollView testID="default-scrollport" />
      <ScrollView testID="compact-rail" horizontal flexGrow={0} flexShrink={0} />
    </ThestralUIProvider>
  )
  expect(getComputedStyle(page.getByTestId('default-scrollport')).flexGrow).toBe('1')
  const rail = getComputedStyle(page.getByTestId('compact-rail'))
  expect(rail.flexGrow).toBe('0')
  expect(rail.flexShrink).toBe('0')
  expect(rail.overflowX).toBe('auto')
})
