import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { act, render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/slider.parts'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

function range() {
  const change = vi.fn()
  const start = vi.fn()
  const move = vi.fn()
  const end = vi.fn()
  const scene = (locked: boolean, name = 'rent') => (
    <ThestralUIProvider config={config}>
      <Slider
        testID="rail"
        name={name}
        defaultValue={[20, 80]}
        onValueChange={change}
        onSlideStart={start}
        onSlideMove={move}
        onSlideEnd={end}
      >
        <Slider.Thumb index={0} testID="low" />
        <Slider.Thumb index={1} testID="high" disabled={locked} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene(true), {
    createNodeMock: () => ({
      measure: (done: (...args: number[]) => void) => done(0, 0, 100, 44, 0, 0),
    }),
  })
  act(() =>
    page
      .getByTestId('rail')
      .props.onLayout({ nativeEvent: { layout: { width: 100, height: 44 } } })
  )
  function send(phase: string, pageX: number) {
    const view = page.UNSAFE_root.find(
      (node) =>
        typeof node.type === 'string' && node.props.onMoveShouldSetResponderCapture
    )
    act(() =>
      view.props[phase]({
        nativeEvent: { pageX, locationX: pageX },
        stopPropagation() {},
      })
    )
  }
  return {
    change,
    start,
    move,
    end,
    send,
    update: (locked: boolean, name?: string) => page.rerender(scene(locked, name)),
  }
}

test('a track drag rejected by the locked endpoint never moves the other thumb', () => {
  const { change, start, move, end, send } = range()
  send('onResponderGrant', 95)
  send('onResponderMove', 45)
  send('onResponderRelease', 45)
  expect.soft(change).not.toHaveBeenCalled()
  expect(start).not.toHaveBeenCalled()
  expect.soft(move).not.toHaveBeenCalled()
  expect.soft(end).not.toHaveBeenCalled()
  send('onResponderGrant', 30)
  send('onResponderMove', 35)
  send('onResponderRelease', 35)
  expect(change.mock.calls).toEqual([[[30, 80]], [[35, 80]]])
  expect(end).toHaveBeenCalledOnce()
})

test('replacing a range field retires its old contact until a new press', () => {
  const { change, end, send, update } = range()
  send('onResponderGrant', 20)
  update(true, 'deposit')
  send('onResponderMove', 45)
  send('onResponderRelease', 45)
  expect.soft(change).not.toHaveBeenCalled()
  expect.soft(end).not.toHaveBeenCalled()
  send('onResponderGrant', 30)
  send('onResponderRelease', 30)
  expect(change).toHaveBeenLastCalledWith([30, 80])
  expect(end).toHaveBeenCalledOnce()
})
