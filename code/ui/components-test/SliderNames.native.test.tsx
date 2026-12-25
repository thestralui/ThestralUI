import { render } from '@testing-library/react-native'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Slider } from '@thestralui/slider'
import { expect, test } from 'vitest'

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
