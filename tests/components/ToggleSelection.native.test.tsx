import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { render, fireEvent, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('multiple controlled toggles accumulate edits within one batch', () => {
  const changed = vi.fn()
  const page = mount(
    <ToggleGroup type="multiple" value={[]} onValueChange={changed}>
      <ToggleGroup.Item testID="a" value="a" />
      <ToggleGroup.Item testID="b" value="b" />
    </ToggleGroup>
  )
  act(() => {
    fireEvent.press(page.getByTestId('a'))
    fireEvent.press(page.getByTestId('b'))
  })
  expect(changed).toHaveBeenLastCalledWith(['a', 'b'])
})
