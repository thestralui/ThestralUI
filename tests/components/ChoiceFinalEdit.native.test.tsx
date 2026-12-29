import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { render, fireEvent, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test.each(['checkbox', 'radio', 'switch', 'toggle'])(
  'a %s notifies its owner even when the edit unmounts the field',
  (kind) => {
    const changed = vi.fn()
    const page = mount(
      kind === 'switch' ? (
        <Switch testID="item" onCheckedChange={changed} />
      ) : kind === 'toggle' ? (
        <ToggleGroup type="single" onValueChange={changed}>
          <ToggleGroup.Item value="yes" testID="item" />
        </ToggleGroup>
      ) : kind === 'checkbox' ? (
        <Checkbox testID="item" onCheckedChange={changed} />
      ) : (
        <RadioGroup onValueChange={changed}>
          <RadioGroup.Item testID="item" value="yes" />
        </RadioGroup>
      )
    )
    act(() => {
      fireEvent.press(page.getByTestId('item'))
      page.unmount()
    })
    expect(changed).toHaveBeenCalledWith(
      kind === 'checkbox' || kind === 'switch' ? true : 'yes'
    )
  }
)

test('batched uncontrolled presses notify for each edit and retain the last value', () => {
  const changed = vi.fn()
  const page = mount(<Checkbox testID="item" onCheckedChange={changed} />)
  act(() => {
    fireEvent.press(page.getByTestId('item'))
    fireEvent.press(page.getByTestId('item'))
  })
  expect(changed.mock.calls).toEqual([[true], [false]])
  expect(page.getByTestId('item').props['aria-checked']).toBe(false)
})
test('declined controlled edits continue to use the owner value', () => {
  const changed = vi.fn()
  const page = mount(<Checkbox checked={false} testID="item" onCheckedChange={changed} />)
  act(() => {
    fireEvent.press(page.getByTestId('item'))
    fireEvent.press(page.getByTestId('item'))
  })
  expect(changed.mock.calls).toEqual([[true], [true]])
})
