import { act, render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

test('an iOS drag starts from the current rail after parent scrolling', () => {
  const change = vi.fn()
  let origin = 200
  const node = {
    measure(report: (...values: number[]) => void) {
      report(0, 0, 100, 100, origin, 0)
    },
  }
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider testID="rail" defaultValue={[50]} onValueChange={change}>
        <Slider.Thumb />
      </Slider>
    </ThestralUIProvider>,
    { createNodeMock: () => node }
  )
  act(() =>
    page
      .getByTestId('rail')
      .props.onLayout({ nativeEvent: { layout: { width: 100, height: 100 } } })
  )
  origin = 100
  function send(key: string, pageX: number, locationX: number) {
    const responder = page.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
    )
    act(() =>
      responder.props[key]({ nativeEvent: { pageX, locationX }, stopPropagation() {} })
    )
  }
  // The event began one point inside a tick on the rail, not at its left edge.
  send('onResponderGrant', 155, 1)
  expect(change).toHaveBeenLastCalledWith([55])
  send('onResponderMove', 160, 1)
  send('onResponderRelease', 160, 1)
  expect(change).toHaveBeenLastCalledWith([60])
})
