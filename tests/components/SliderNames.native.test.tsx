import type { ThestralUIElement } from 'thestralui/styling'
import { Label } from '@thestralui/ui/components/typography/label/index'
import { focusFocusable } from 'thestralui/unstyled'
import { createRef } from 'react'
import { act, render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

test('the slider name follows the adjustable thumbs and preserves explicit labels', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider aria-label="Volume" value={[40]}>
        <Slider.Thumb testID="single" />
      </Slider>
      <Slider accessibilityLabel="Price" value={[10, 20]}>
        <Slider.Thumb testID="min" index={0} />
        <Slider.Thumb testID="max" index={1} aria-label="Offer ceiling" />
      </Slider>
    </ThestralUIProvider>
  )
  const label = (id: string) => page.getByTestId(id).props['aria-label']
  expect(label('single')).toBe('Volume')
  expect(label('min')).toContain('Price')
  expect(label('min')).not.toBe('Price')
  expect(label('max')).toBe('Offer ceiling')
})

test('caption activation and root focus reach the first available thumb', () => {
  const ref = createRef<ThestralUIElement>()
  const thumb = { focus: vi.fn() }
  const rail = { focus: vi.fn() }
  const page = render(
    <ThestralUIProvider config={config}>
      <Label htmlFor="price">Price</Label>
      <Slider id="price" ref={ref} value={[5, 12]}>
        <Slider.Thumb disabled index={0} testID="fixed" />
        <Slider.Thumb index={1} testID="adjustable" />
      </Slider>
    </ThestralUIProvider>,
    {
      createNodeMock: ({ props }) =>
        (props as { testID?: string }).testID === 'adjustable' ? thumb : rail,
    }
  )
  act(() => focusFocusable('price'))
  expect.soft(thumb.focus).toHaveBeenCalledOnce()
  act(() => ref.current?.focus())
  expect.soft(thumb.focus).toHaveBeenCalledTimes(2)
  expect.soft(rail.focus).not.toHaveBeenCalled()
  expect(page.getByTestId('adjustable').props['aria-label']).toContain('Price')
})
