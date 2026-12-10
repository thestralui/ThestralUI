import { act, cleanup, render } from '@testing-library/react'
import { Activity } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { createAnimations } from '@thestralui/animations-css'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test.each([0, 16])(
  'detaching a CSS enter cancels its pending frame after %i ms',
  (elapsed) => {
    vi.useFakeTimers()
    const config = createThestralUI({
      ...getDefaultThestralUIConfig(),
      animations: { ...createAnimations({}), useAnimations: () => null },
    })
    const card = <View transition="100ms" opacity="1 enter:0" />
    const route = (hidden: boolean) => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Activity mode={hidden ? 'hidden' : 'visible'}>{card}</Activity>
      </ThestralUIProvider>
    )
    const page = render(null)
    const baseline = vi.getTimerCount()
    page.rerender(route(false))
    act(() => vi.advanceTimersByTime(elapsed))
    expect(vi.getTimerCount()).toBeGreaterThan(baseline)
    page.rerender(route(true))
    expect(vi.getTimerCount()).toBe(baseline)
    page.rerender(route(false))
    act(() => vi.advanceTimersByTime(48))
    expect(vi.getTimerCount()).toBe(baseline)
  }
)

test.each([false, true])(
  'detaching a CSS update releases its wait, sampled %s',
  async (sampled) => {
    vi.useFakeTimers()
    const config = createThestralUI({
      ...getDefaultThestralUIConfig(),
      animations: createAnimations({ quick: 'ease-out 100ms' }),
    })
    const notice = vi.fn()
    const route = (hidden: boolean, opacity: number) => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Activity mode={hidden ? 'hidden' : 'visible'}>
          <View
            data-testid="card"
            transition="quick"
            opacity={opacity}
            onTransition={notice}
          />
        </Activity>
      </ThestralUIProvider>
    )
    const page = render(route(false, 1))
    let interrupt!: () => void
    const finished = new Promise<void>((_, reject) => {
      interrupt = () => reject(new Error('Interrupted'))
    })
    const animations = vi.fn(
      () => [{ finished, playState: 'running' }] as unknown as Animation[]
    )
    const node = page.getByTestId('card')
    node.getAnimations = animations
    const baseline = vi.getTimerCount()
    page.rerender(route(false, 0.5))
    expect(notice).toHaveBeenCalledWith({ phase: 'start', cause: 'update' })
    if (sampled) {
      act(() => vi.advanceTimersByTime(16))
      expect(animations).toHaveBeenCalledOnce()
    }
    page.rerender(route(true, 0.5))
    expect(vi.getTimerCount()).toBe(baseline)
    notice.mockClear()
    animations.mockClear()
    await act(async () => {
      if (sampled) {
        animations.mockReturnValue([])
        interrupt()
      }
      vi.advanceTimersByTime(100)
    })
    expect(animations).not.toHaveBeenCalled()
    expect(notice).not.toHaveBeenCalled()
    page.rerender(route(false, 0.5))
    animations.mockReturnValue([])
    page.rerender(route(false, 1))
    await act(async () => vi.advanceTimersByTime(32))
    expect(notice.mock.calls.map(([event]) => event)).toEqual([
      { phase: 'start', cause: 'update' },
      { phase: 'end', cause: 'update', finished: true },
    ])
  }
)
