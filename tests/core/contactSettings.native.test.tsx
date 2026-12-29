import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { act, render } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
function action(props: Record<string, unknown>) {
  const screen = render(
    <ThestralUIProvider config={config}>
      <View testID="panel" onPress={() => {}} {...props} />
    </ThestralUIProvider>
  )
  return () => screen.getByTestId('panel').props
}
test('cancellation can be refused', () => {
  const props = action({ cancelable: false })
  expect(props().onResponderTerminationRequest(pressEvent())).toBe(false)
})
test('a minimum press duration preserves feedback until its deadline', async () => {
  vi.useFakeTimers()
  try {
    const onPressOut = vi.fn()
    const props = action({ onPressOut, minPressDuration: 220 })
    await act(async () => {
      props().onResponderGrant(pressEvent())
      props().onResponderRelease(pressEvent())
    })
    expect(onPressOut).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(220)
    })
    expect(onPressOut).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})
test('native hardware focus paints the requested indicator', async () => {
  const props = action({ opacity: '1 focus-visible:0.5' })
  await act(async () => {
    props().onFocus({ target: 1, currentTarget: 1 })
  })
  expect(StyleSheet.flatten(props().style).opacity).toBe(0.5)
})
