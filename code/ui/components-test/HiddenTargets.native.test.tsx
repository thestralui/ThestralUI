import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/visually-hidden'
import { Text } from '@thestralui/core'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('independently named children keep separate native accessibility nodes', () => {
  const page = mount(
    <VisuallyHidden testID="group">
      <Text accessible accessibilityLabel="Status" testID="one">
        Open
      </Text>
      <Text accessible accessibilityLabel="Date" testID="two">
        Today
      </Text>
    </VisuallyHidden>
  )
  expect(page.getByTestId('group').props.accessible).toBe(false)
  expect(page.getByTestId('one').props.accessible).toBe(true)
  expect(page.getByTestId('two').props.accessible).toBe(true)
})
