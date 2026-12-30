import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/index'

import { render, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))

function rail(props: React.ComponentProps<typeof Slider> = {}, locked = false) {
  const node = {
    measure(callback: (...pos: number[]) => void) {
      callback(0, 0, 100, 100, 100, 0)
    },
    focus() {},
  }
  const scene = (disabled = false) => (
    <ThestralUIProvider config={config}>
      <Slider testID="rail" defaultValue={[30]} disabled={disabled} {...props}>
        <Slider.Thumb disabled={locked} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene(), { createNodeMock: () => node })
  act(() =>
    page
      .getByTestId('rail')
      .props.onLayout({ nativeEvent: { layout: { width: 100, height: 100 } } })
  )
  function send(key: string, pageX: number, locationX = pageX - 100) {
    const target = page.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
    )
    act(() =>
      target.props[key]?.({ nativeEvent: { pageX, locationX }, stopPropagation() {} })
    )
  }
  return { send, disable: () => page.rerender(scene(true)) }
}

test('a drag notifies the owner before slide end inside a single batch', () => {
  const order: string[] = []
  const { send } = rail({
    onValueChange: () => order.push('value'),
    onSlideEnd: () => order.push('end'),
  })
  act(() => {
    send('onResponderGrant', 160)
    send('onResponderRelease', 160)
  })
  expect(order).toEqual(['value', 'end'])
})
