import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { focusFocusable } from 'thestralui/unstyled'
import { render, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('programmatic focus reaches the native group without selecting a value', () => {
  const focus = vi.fn(),
    change = vi.fn()
  render(
    <ThestralUIProvider config={config}>
      <ToggleGroup type="single" id="group" onValueChange={change}>
        <ToggleGroup.Item value="yes" />
      </ToggleGroup>
    </ThestralUIProvider>,
    { createNodeMock: () => ({ focus }) }
  )
  act(() => focusFocusable('group', false))
  expect(focus).toHaveBeenCalledOnce()
  expect(change).not.toHaveBeenCalled()
})
