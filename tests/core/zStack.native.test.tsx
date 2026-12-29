import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { ZStack } from '@thestralui/ui/components/layout/stack/index'
import { StyleSheet, View } from 'react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('the first layer sizes the stack while subsequent layers occupy the same bounds', () => {
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ZStack testID="stack">
        {false}
        <View testID="photo" style={{ height: 80 }} />
        <View testID="badge" />
      </ZStack>
    </ThestralUIProvider>
  )
  const stack = tree.getByTestId('stack')
  expect(StyleSheet.flatten(stack.props.style).position).toBe('relative')
  const hostParent = (node: typeof stack) => {
    let parent = node.parent
    while (parent && typeof parent.type !== 'string') parent = parent.parent
    return parent
  }
  expect(hostParent(tree.getByTestId('photo'))?.props.testID).toBe('stack')
  const overlay = hostParent(tree.getByTestId('badge'))!
  expect(hostParent(overlay)?.props.testID).toBe('stack')
  expect(StyleSheet.flatten(overlay.props.style)).toMatchObject({
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  })
  expect(overlay.props.pointerEvents).toBe('box-none')
})
