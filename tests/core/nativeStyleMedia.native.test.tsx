import { act, fireEvent, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  getMedia,
  style,
  ThestralUIProvider,
  View,
  setMediaState,
  updateMediaListeners,
} from 'thestralui/styling'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const media = style({ opacity: '1 sm:0.5' })
test('conditional style fragments subscribe to their own media keys', async () => {
  const initial = getMedia()
  try {
    setMediaState({ ...initial, sm: false })
    const screen = render(
      <ThestralUIProvider config={config}>
        <View testID="panel" style={media} />
      </ThestralUIProvider>
    )
    const read = () => StyleSheet.flatten(screen.getByTestId('panel').props.style).opacity
    expect(read()).toBe(1)
    await act(async () => {
      setMediaState({ ...getMedia(), sm: true })
      updateMediaListeners()
    })
    expect(read()).toBe(0.5)
  } finally {
    setMediaState(initial)
    updateMediaListeners()
  }
})

const card = style({ opacity: '1 @sm/card:0.5' })
test('a named container condition inside a style fragment follows layout', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <View testID="row" container="card">
        <View style={card} testID="box" />
      </View>
    </ThestralUIProvider>
  )
  const read = () => StyleSheet.flatten(screen.getByTestId('box').props.style).opacity
  const layout = (width: number) =>
    fireEvent(screen.getByTestId('row'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width, height: 100 } },
    })
  layout(1000)
  expect(read()).toBe(1)
  layout(300)
  expect(read()).toBe(0.5)
  layout(1200)
  expect(read()).toBe(1)
})
