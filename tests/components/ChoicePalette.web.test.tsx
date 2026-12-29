import { render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { expect, test, vi, afterEach } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

afterEach(() => vi.unstubAllGlobals())

test('forced colors distinguish checked choices and the active slider range', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
  )
  const page = render(
    <ThestralUIProvider config={config}>
      <Checkbox defaultChecked />
      <RadioGroup defaultValue="one">
        <RadioGroup.Item value="one" />
      </RadioGroup>
      <Slider>
        <Slider.Track testID="track">
          <Slider.TrackActive testID="active" />
        </Slider.Track>
      </Slider>
    </ThestralUIProvider>
  )
  const css = config.getCSS()
  const forced = css.slice(css.indexOf('@media (forced-colors: active)'))
  const rules = [
    ...forced.matchAll(
      /([^{}]+)\{([^{}]*background-color:\s*(Highlight|CanvasText)\b[^{}]*)\}/g
    ),
  ]
  function backgroundFor(node: HTMLElement) {
    return rules.find(([, selector]) => node.matches(selector.trim()))?.[3]
  }
  expect(backgroundFor(page.getByRole('checkbox'))).toBe('Highlight')
  expect(backgroundFor(page.getByRole('radio'))).toBe('Highlight')
  expect(backgroundFor(page.getByTestId('active'))).toBe('Highlight')
  expect(backgroundFor(page.getByTestId('track'))).toBe('CanvasText')
})
