import { cleanup, render } from '@testing-library/react'
import { createAnimations } from '@thestralui/animations-css'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { PopupTriggerMap } from '@thestralui/floating'
import {
  PopperAnchor,
  PopperContent,
  PopperProviderFast,
  PopperProviderSlow,
} from '@thestralui/popper'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI({
  ...getDefaultThestralUIConfig('web'),
  animations: createAnimations({ move: 'transform 140ms linear' }),
})
afterEach(cleanup)

test('scoped hover registration follows replacement anchor nodes', () => {
  const elements = new PopupTriggerMap()
  const reference = { current: null as Element | null }
  const refs = {
    reference,
    setReference: (element: Element | null) => {
      reference.current = element
    },
  }
  const scene = (key: string) => (
    <ThestralUIProvider config={config}>
      <PopperProviderSlow
        scope="switch"
        refs={refs as never}
        update={() => {}}
        triggerElements={elements}
      >
        <PopperAnchor scope="switch" asChild>
          <button key={key}>switch</button>
        </PopperAnchor>
      </PopperProviderSlow>
    </ThestralUIProvider>
  )
  const view = render(scene('a'))
  const old = view.getByRole('button')
  expect(elements.hasElement(old)).toBe(true)
  view.rerender(scene('b'))
  const live = view.getByRole('button')
  expect(live).not.toBe(old)
  expect(elements.hasElement(old)).toBe(false)
  expect(elements.hasElement(live)).toBe(true)
  view.unmount()
  expect(elements.hasElement(live)).toBe(false)
})

test('a successfully measured origin enables popper position transitions', () => {
  const refs = { floating: { current: null }, setFloating: vi.fn() }
  const view = render(
    <ThestralUIProvider config={config}>
      <PopperProviderFast open refs={refs as never} isPositioned x={0} y={0}>
        <PopperContent animatePosition transition="move" data-testid="body" />
      </PopperProviderFast>
    </ThestralUIProvider>
  )
  const wrapper = view.getByTestId('body').parentElement!
  expect(wrapper.style.transition).toContain('140ms')
  expect(getComputedStyle(wrapper).opacity).not.toBe('0')
})
