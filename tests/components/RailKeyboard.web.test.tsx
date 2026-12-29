import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { test, expect, vi, afterEach } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { fireEvent } from '@testing-library/react'
afterEach(() => vi.unstubAllGlobals())
const config = createThestralUI(getDefaultThestralUIConfig())

test('the root can observe and prevent keyboard adjustments', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
  )
  const change = vi.fn(),
    key = vi.fn((event: { preventDefault(): void }) => event.preventDefault())
  const page = render(
    <ThestralUIProvider config={config}>
      <Slider onValueChange={change} onKeyDown={key}>
        <Slider.Thumb />
      </Slider>
    </ThestralUIProvider>
  )
  fireEvent.keyDown(page.getByRole('slider'), { key: 'ArrowRight' })
  expect(key).toHaveBeenCalledOnce()
  expect(change).not.toHaveBeenCalled()
})
