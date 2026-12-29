import * as native from 'react-native'
import { render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})

test('a nested Android system font clears the branded ancestor but a root retains exact numeric weights', () => {
  const config = createThestralUI(defaultConfig)
  const Ancestor = native.unstable_TextAncestorContext as React.Context<boolean>
  const page = render(
    <ThestralUIProvider config={config}>
      <Text fontFamily="body" fontWeight="500" testID="root">
        Root
      </Text>
      <Text fontFamily="Brand">
        <Ancestor value={true}>
          <Text fontFamily="body" fontWeight="500" testID="nested">
            Nested
          </Text>
        </Ancestor>
      </Text>
    </ThestralUIProvider>
  )
  const style = (id: string) =>
    Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
  expect(style('root').fontFamily).toBeUndefined()
  expect(String(style('root').fontWeight)).toBe('500')
  expect(style('nested').fontFamily).toBe('sans-serif')
})
