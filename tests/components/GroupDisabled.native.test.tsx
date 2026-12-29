import { cleanup, fireEvent, render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, Text, ThestralUIProvider } from 'thestralui/styling'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { Group } from '@thestralui/ui/components/layout/group/index'
import { Square, Circle } from '@thestralui/ui/components/layout/shapes/index'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)
afterEach(cleanup)
const mount = (child: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>)

test.each(['Group', 'ToggleGroup'] as const)(
  'a disabled %s cannot invoke its own press callback',
  (kind) => {
    const onPress = vi.fn()
    const props = { testID: 'root', disabled: true, onPress }
    const page = mount(
      kind === 'Group' ? <Group {...props} /> : <ToggleGroup type="single" {...props} />
    )
    const root = page.getByTestId('root')
    // fireEvent.press searches composite ancestors and can call the original
    // author prop even when the host has detached its responder.
    const event = pressEvent()
    if (root.props.onStartShouldSetResponder?.(event)) {
      root.props.onResponderGrant(event)
      root.props.onResponderRelease(event)
    }
    expect(root.props.onStartShouldSetResponder?.(event)).not.toBe(true)
    expect(onPress).not.toHaveBeenCalled()
    expect(root.props.accessibilityState?.disabled ?? root.props['aria-disabled']).toBe(
      true
    )
  }
)

test('a disabled toggle group publishes its state on the root', () => {
  const root = mount(<ToggleGroup type="multiple" disabled testID="root" />).getByTestId(
    'root'
  )
  expect(root.props.accessibilityState?.disabled ?? root.props['aria-disabled']).toBe(
    true
  )
})

test.each([{ 'aria-disabled': true }, { accessibilityState: { disabled: true } }])(
  'disabled group semantics reach child toggles for %o',
  (disabled) => {
    const change = vi.fn()
    const page = mount(
      <ToggleGroup type="single" {...disabled} onValueChange={change}>
        <ToggleGroup.Item testID="item" value="a">
          <Text>A</Text>
        </ToggleGroup.Item>
      </ToggleGroup>
    )
    const item = page.getByTestId('item')
    fireEvent.press(item)
    expect(change).not.toHaveBeenCalled()
    expect(item.props.accessibilityState?.disabled ?? item.props['aria-disabled']).toBe(
      true
    )
  }
)

test.each([{ 'aria-disabled': true }, { accessibilityState: { disabled: true } }])(
  'disabled tab semantics prevent selection for %o',
  (disabled) => {
    const change = vi.fn()
    const page = mount(
      <Tabs onValueChange={change}>
        <Tabs.List>
          <Tabs.Tab testID="item" value="a" {...disabled}>
            <Text>A</Text>
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
    )
    const item = page.getByTestId('item')
    fireEvent.press(item)
    expect(change).not.toHaveBeenCalled()
    expect(item.props.accessibilityState?.disabled ?? item.props['aria-disabled']).toBe(
      true
    )
  }
)

test.each([Square, Circle])(
  'disabled pressable shape exposes its disabled state: $displayName',
  (Shape) => {
    const item = mount(<Shape testID="item" disabled onPress={vi.fn()} />).getByTestId(
      'item'
    )
    expect(item.props.accessibilityState?.disabled ?? item.props['aria-disabled']).toBe(
      true
    )
  }
)
