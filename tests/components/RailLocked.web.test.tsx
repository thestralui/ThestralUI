import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { test, expect, vi, afterEach } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { fireEvent } from '@testing-library/react'
afterEach(() => vi.unstubAllGlobals())
const config = createThestralUI(getDefaultThestralUIConfig())

test('a locked thumb stays out of keyboard navigation and cannot be stepped', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
  )
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <Slider onValueChange={change}>
        <Slider.Thumb disabled />
      </Slider>
    </ThestralUIProvider>
  )
  const mark = page.getByRole('slider')
  fireEvent.keyDown(mark, { key: 'ArrowRight' })
  expect(change).not.toHaveBeenCalled()
  expect(mark.tabIndex).toBe(-1)
})
