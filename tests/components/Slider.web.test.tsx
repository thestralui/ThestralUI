import { createRef } from 'react'
import type { ThestralUIElement } from 'thestralui/styling'
import { Label } from '@thestralui/ui/components/typography/label/index'
import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { act, cleanup, render, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

type IntersectionCallback = (
  entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]
) => void

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = []
  callback: IntersectionCallback
  options?: IntersectionObserverInit

  constructor(callback: IntersectionCallback, options?: IntersectionObserverInit) {
    this.callback = callback
    this.options = options
    MockIntersectionObserver.instances.push(this)
  }

  observe() {}
  disconnect() {}

  setIntersecting(isIntersecting: boolean) {
    this.callback([{ isIntersecting }])
  }
}

describe('Slider measurement interval', () => {
  let previousDisableInterval: string | undefined

  beforeEach(() => {
    previousDisableInterval = process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
    delete process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
    vi.useFakeTimers()
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
    MockIntersectionObserver.instances = []
  })

  afterEach(() => {
    cleanup()
    vi.clearAllTimers()
    vi.restoreAllMocks()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    if (previousDisableInterval === undefined) {
      delete process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
    } else {
      process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL = previousDisableInterval
    }
  })

  it('is lazy, shared, and scoped to intersecting sliders', async () => {
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval')
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')
    const { Slider } = await import('@thestralui/ui/components/forms/slider/index')

    expect(setIntervalSpy).not.toHaveBeenCalled()

    const first = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Slider defaultValue={[50]} />
      </ThestralUIProvider>
    )
    const second = render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Slider defaultValue={[50]} />
      </ThestralUIProvider>
    )

    const measurementObservers = MockIntersectionObserver.instances.filter((instance) =>
      Array.isArray(instance.options?.threshold)
    )
    expect(measurementObservers).toHaveLength(2)
    expect(setIntervalSpy).not.toHaveBeenCalled()

    act(() => measurementObservers[0].setIntersecting(true))
    expect(setIntervalSpy).toHaveBeenCalledTimes(1)

    act(() => measurementObservers[1].setIntersecting(true))
    expect(setIntervalSpy).toHaveBeenCalledTimes(1)

    act(() => measurementObservers[0].setIntersecting(false))
    expect(clearIntervalSpy).not.toHaveBeenCalled()

    act(() => measurementObservers[1].setIntersecting(false))
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1)

    act(() => measurementObservers[0].setIntersecting(true))
    act(() => measurementObservers[1].setIntersecting(true))
    expect(setIntervalSpy).toHaveBeenCalledTimes(2)

    first.unmount()
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1)
    second.unmount()
    expect(clearIntervalSpy).toHaveBeenCalledTimes(2)
  })

  it('respects the interval disable guard when a slider becomes active', async () => {
    process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL = '1'
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval')
    const { Slider } = await import('@thestralui/ui/components/forms/slider/index')

    render(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Slider defaultValue={[50]} />
      </ThestralUIProvider>
    )
    const measurementObserver = MockIntersectionObserver.instances.find((instance) =>
      Array.isArray(instance.options?.threshold)
    )
    expect(measurementObserver).toBeDefined()
    act(() => measurementObserver!.setIntersecting(true))

    expect(setIntervalSpy).not.toHaveBeenCalled()
  })

  it('a label and root focus move focus to the adjustable slider thumb', async () => {
    const { Slider } = await import('@thestralui/ui/components/forms/slider/index')
    const ref = createRef<ThestralUIElement>()
    const page = render(
      <ThestralUIProvider config={conf}>
        <Label htmlFor="level">Level</Label>
        <Slider id="level" ref={ref} defaultValue={[4]}>
          <Slider.Thumb />
        </Slider>
      </ThestralUIProvider>
    )
    const thumb = page.getByRole('slider')
    fireEvent.click(page.getByText('Level'))
    expect.soft(thumb).toHaveFocus()
    act(() => thumb.blur())
    act(() => ref.current?.focus())
    expect(thumb).toHaveFocus()
  })

  it('a press on a nested mark focuses its thumb and starts a thumb drag', async () => {
    const { SliderProvider } =
      await import('@thestralui/ui/components/forms/slider/slider.constants')
    const { SliderImpl } =
      await import('@thestralui/ui/components/forms/slider/slider-impl')
    const start = vi.fn()
    const thumbs = new Map()
    const page = render(
      <ThestralUIProvider config={conf}>
        <SliderProvider thumbs={thumbs}>
          <SliderImpl
            orientation="horizontal"
            onSlideStart={start}
            onSlideMove={vi.fn()}
            onSlideEnd={vi.fn()}
            onHomeKeyDown={vi.fn()}
            onEndKeyDown={vi.fn()}
            onStepKeyDown={vi.fn()}
          >
            <button
              type="button"
              ref={(node) => {
                if (node) thumbs.set(node, 0)
              }}
            >
              <span>Mark</span>
            </button>
          </SliderImpl>
        </SliderProvider>
      </ThestralUIProvider>
    )
    const mark = page.getByText('Mark')
    fireEvent.mouseDown(mark, { button: 0, clientX: 44, clientY: 4 })
    fireEvent.mouseUp(mark)
    expect(start).toHaveBeenCalledWith(expect.anything(), 'thumb')
    expect(page.getByRole('button')).toHaveFocus()
  })
  it('preserves page scrolling and declines disabled gestures', async () => {
    const { Slider } = await import('@thestralui/ui/components/forms/slider/index')
    const grant = vi.fn()
    const scene = (disabled: boolean) => (
      <ThestralUIProvider config={conf}>
        <Slider disabled={disabled} onResponderGrant={grant} testID="rail">
          <Slider.Track testID="track" />
        </Slider>
      </ThestralUIProvider>
    )
    const page = render(scene(true))
    const track = page.getByTestId('track')
    fireEvent.mouseDown(track, { button: 0, buttons: 1 })
    fireEvent.mouseUp(track)
    expect(grant).not.toHaveBeenCalled()
    const touch = { target: track, identifier: 1, pageX: 20, pageY: 20 }
    expect(
      fireEvent.touchStart(track, { touches: [touch], changedTouches: [touch] })
    ).toBe(true)
    fireEvent.touchEnd(track, { touches: [], changedTouches: [touch] })
    page.rerender(scene(false))
    expect(
      fireEvent.touchStart(track, { touches: [touch], changedTouches: [touch] })
    ).toBe(true)
    fireEvent.touchEnd(track, { touches: [], changedTouches: [touch] })
  })

  it('Home and End change the thumb the user is operating', async () => {
    const { Slider } = await import('@thestralui/ui/components/forms/slider/index')
    const view = render(
      <ThestralUIProvider config={conf}>
        <Slider defaultValue={[10, 60]}>
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} />
        </Slider>
      </ThestralUIProvider>
    )
    const [first, second] = view.getAllByRole('slider')
    act(() => second.focus())
    fireEvent.keyDown(second, { key: 'Home' })
    expect([first, second].map((el) => el.getAttribute('aria-valuenow'))).toEqual([
      '0',
      '10',
    ])
    act(() => first.focus())
    fireEvent.keyDown(first, { key: 'End' })
    expect([first, second].map((el) => el.getAttribute('aria-valuenow'))).toEqual([
      '10',
      '100',
    ])
  })
})
