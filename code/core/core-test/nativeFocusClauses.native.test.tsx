import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { act, render } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a tabbable panel shows focus feedback without an action', async () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <View testID="panel" tabIndex={0} opacity="1 focus-visible:0.5" />
    </ThestralUIProvider>
  )
  const panel = () => screen.getByTestId('panel').props
  await act(async () => {
    panel().onFocus({ target: 2, currentTarget: 2 })
  })
  expect(StyleSheet.flatten(panel().style).opacity).toBe(0.5)
})
test('a child can follow group focus-visible state', async () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <View testID="panel" group="entry" onPress={() => {}} opacity="1 focus-visible:0.5">
        <View testID="child" opacity="1 group-focus-visible/entry:0.4" />
      </View>
    </ThestralUIProvider>
  )
  const node = (id: string) => screen.getByTestId(id).props
  await act(async () => {
    node('panel').onFocus({ target: 2, currentTarget: 2 })
  })
  expect(StyleSheet.flatten(node('child').style).opacity).toBe(0.4)
})
