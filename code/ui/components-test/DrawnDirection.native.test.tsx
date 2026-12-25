import { render, fireEvent } from '@testing-library/react-native'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Progress, Slider } from 'thestralui'
import { expect, test } from 'vitest'

const config = createThestralUI(defaultConfig)

test('drawn progress mirrors the fill translation when the physical origin is on the right', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Progress testID="track" direction="rtl" value={50}>
        <Progress.Indicator testID="fill" />
      </Progress>
    </ThestralUIProvider>
  )
  fireEvent(page.getByTestId('track'), 'layout', {
    nativeEvent: { layout: { width: 100 } },
  })
  expect(
    Object.assign({}, ...[page.getByTestId('track').props.style].flat(Infinity)).direction
  ).toBe('rtl')
  expect(
    Object.assign({}, ...[page.getByTestId('fill').props.style].flat(Infinity)).transform
  ).toContainEqual({ translateX: 150 })
})

test('iOS directional sliders use a physical coordinate system inside the responder', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider dir="rtl" value={[25]}>
        <Slider.Thumb />
      </Slider>
    </ThestralUIProvider>
  )
  const responder = page.UNSAFE_root.find(
    (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
  )
  expect(responder.props.style.direction).toBe('ltr')
})
