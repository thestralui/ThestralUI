import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { render, fireEvent } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a drawn single toggle can both select and clear an empty value', () => {
  const page = mount(
    <ToggleGroup type="single">
      <ToggleGroup.Item testID="blank" value="" />
    </ToggleGroup>
  )
  const selected = () => page.getByTestId('blank').props.accessibilityState?.selected
  expect(selected()).toBe(false)
  fireEvent.press(page.getByTestId('blank'))
  expect(selected()).toBe(true)
  fireEvent.press(page.getByTestId('blank'))
  expect(selected()).toBe(false)
})
