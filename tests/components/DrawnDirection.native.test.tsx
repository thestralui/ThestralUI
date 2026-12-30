import { render, fireEvent } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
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

test('drawn iOS slider endpoints mirror the same inset at either end of a card', () => {
  const width = 160
  const diameter = 28
  const scene = (dir: 'ltr' | 'rtl') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider dir={dir} width={width} value={[0, 100]} size="xl">
        <Slider.Thumb testID="minimum" index={0} />
        <Slider.Thumb testID="maximum" index={1} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene('ltr'))
  function center(id: string) {
    const style = Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
    const size = Math.max(style.minWidth, diameter)
    const offset = style.transform.find(
      (t: { translateX?: number }) => t.translateX !== undefined
    ).translateX
    return style.left != null
      ? (width * parseFloat(style.left)) / 100 + style.marginLeft + size / 2 + offset
      : width * (1 - parseFloat(style.right) / 100) -
          style.marginRight -
          size / 2 +
          offset
  }
  const left = center('minimum')
  const right = center('maximum')
  expect(left).toBeGreaterThan(0)
  expect(right).toBeLessThan(width)
  page.rerender(scene('rtl'))
  expect.soft(center('minimum')).toBeCloseTo(width - left)
  expect.soft(center('maximum')).toBeCloseTo(width - right)
})
