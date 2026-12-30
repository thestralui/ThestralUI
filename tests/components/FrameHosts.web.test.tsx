import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dismissable, getDismissableLayerCount } from 'thestralui/unstyled'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { createRef, type ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

const frame = document.createElement('iframe')

function renderFrame(children: ReactNode) {
  document.body.appendChild(frame)
  const container = frame.contentDocument!.body.appendChild(document.createElement('div'))
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>,
    { container }
  )
}

afterEach(() => {
  cleanup()
  frame.remove()
  vi.unstubAllGlobals()
})

test('an iframe layer forwards its host and unregisters on unmount', () => {
  const ref = createRef<HTMLElement>()
  const initial = getDismissableLayerCount()
  const view = renderFrame(
    <Dismissable asChild ref={ref}>
      <div>Dialog</div>
    </Dismissable>
  )
  expect(ref.current).toBe(view.getByText('Dialog'))
  expect(getDismissableLayerCount()).toBe(initial + 1)
  view.unmount()
  expect(ref.current).toBeNull()
  expect(getDismissableLayerCount()).toBe(initial)
})

test('an iframe slider prevents the browser from scrolling on touchstart', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = vi.fn()
      disconnect = vi.fn()
    }
  )
  const view = renderFrame(<Slider defaultValue={[50]} id="level" />)
  const rail = view.container.querySelector('#level')!
  const event = new Event('touchstart', { cancelable: true })
  rail.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  const pinch = Object.assign(new Event('touchstart', { cancelable: true }), {
    touches: [{}, {}],
  })
  expect(rail.dispatchEvent(pinch)).toBe(true)
  view.unmount()
  expect(rail.dispatchEvent(new Event('touchstart', { cancelable: true }))).toBe(true)
})

test('an iframe slider leaves supported panning, zoom and disabled rails to the browser', () => {
  const view = renderFrame(<Slider disabled defaultValue={[50]} id="level" />)
  const rail = view.container.querySelector('#level')!
  const touch = () => new Event('touchstart', { cancelable: true })
  expect(rail.dispatchEvent(touch())).toBe(true)
  const supports = vi.fn(() => true)
  Object.defineProperty(rail.ownerDocument.defaultView!, 'CSS', {
    configurable: true,
    value: { supports },
  })
  for (const orientation of ['horizontal', 'vertical'] as const) {
    view.rerender(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider defaultValue={[50]} id="level" orientation={orientation} />
      </ThestralUIProvider>
    )
    expect(supports).toHaveBeenCalledWith(
      'touch-action',
      orientation === 'horizontal' ? 'pan-y pinch-zoom' : 'pan-x pinch-zoom'
    )
    expect(view.container.querySelector('#level')!.dispatchEvent(touch())).toBe(true)
  }
})

test('a touch on a second iframe thumb leaves scrolling available and focuses that thumb', () => {
  const view = renderFrame(
    <Slider defaultValue={[20, 60]}>
      <Slider.Thumb index={0} />
      <Slider.Thumb index={1} />
    </Slider>
  )
  const [, thumb] = view.getAllByRole('slider')
  const touch = { target: thumb, identifier: 1, pageX: 60, pageY: 5 }
  const allowed = fireEvent.touchStart(thumb, {
    touches: [touch],
    changedTouches: [touch],
  })
  fireEvent.touchEnd(thumb, { touches: [], changedTouches: [touch] })
  expect.soft(allowed).toBe(true)
  expect(thumb.ownerDocument.activeElement).toBe(thumb)
})
