import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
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

test.each(['termination', 'disable'])('an iOS drag closes once on %s', (reason) => {
  const end = vi.fn()
  const { send, disable } = rail({ onSlideEnd: end })
  send('onResponderGrant', 160)
  send('onResponderMove', 170)
  if (reason === 'disable') disable()
  else send('onResponderTerminate', 170)
  expect(end).toHaveBeenCalledTimes(1)
  expect(end.mock.calls[0][1]).toBe(70)
  send('onResponderRelease', 170)
  expect(end).toHaveBeenCalledTimes(1)
})
