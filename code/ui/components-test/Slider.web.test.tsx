import { createRef } from 'react'
import type { ThestralUIElement } from '@thestralui/core'
import { Label } from '@thestralui/label'
import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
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
    const { Slider } = await import('@thestralui/slider')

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
    const { Slider } = await import('@thestralui/slider')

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
    const { Slider } = await import('@thestralui/slider')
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
})
