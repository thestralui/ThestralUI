import { act, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('press feedback alone does not claim an actionable ancestor’s responder', () => {
  const action = vi.fn()
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View testID="parent" onPress={action}>
        <View testID="panel" backgroundColor="white press:red" />
      </View>
    </ThestralUIProvider>
  )
  const panel = tree.getByTestId('panel').props
  expect(panel.onStartShouldSetResponder?.(pressEvent()) ?? false).toBe(false)
  expect(tree.getByTestId('parent').props.onStartShouldSetResponder(pressEvent())).toBe(
    true
  )
})
test('reusing a mounted row for another record invalidates the old grant', () => {
  const first = vi.fn(),
    second = vi.fn()
  const screen = (id: string, onPress: () => void) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View testID={id} onPress={onPress} />
    </ThestralUIProvider>
  )
  const tree = render(screen('a', first))
  act(() => {
    tree.getByTestId('a').props.onResponderGrant(pressEvent())
  })
  tree.rerender(screen('b', second))
  act(() => {
    tree.getByTestId('b').props.onResponderRelease(pressEvent())
  })
  expect(first).not.toHaveBeenCalled()
  expect(second).not.toHaveBeenCalled()
  act(() => {
    tree.getByTestId('b').props.onResponderGrant(pressEvent())
    tree.getByTestId('b').props.onResponderRelease(pressEvent())
  })
  expect(second).toHaveBeenCalledTimes(1)
})
