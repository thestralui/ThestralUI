import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Dismissable, getDismissableLayerCount } from '@thestralui/dismissable'
import { Slider } from '@thestralui/slider'
import { cleanup, render } from '@testing-library/react'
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
})
