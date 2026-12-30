import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Adapt } from '@thestralui/ui/components/overlays/adapt/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { render, act } from '@testing-library/react-native'
import { test, expect, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('adapted Select opens on ArrowDown and moves to enabled ends of the list', () => {
  const opened = vi.fn()
  const active = vi.fn()
  const focus = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <Select onOpenChange={opened} onActiveChange={active}>
        <Select.Trigger testID="opener" />
        <Adapt when>
          <View>
            <Adapt.Contents />
          </View>
        </Adapt>
        <Select.Content>
          <Select.Viewport>
            <Select.Item value="a" disabled>
              Disabled first
            </Select.Item>
            <Select.Item value="b" testID="first">
              First
            </Select.Item>
            <Select.Item value="c" testID="last">
              Last
            </Select.Item>
            <Select.Item value="d" disabled>
              Disabled last
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
    </ThestralUIProvider>,
    {
      createNodeMock: ({ props }) => ({
        focus: () => focus((props as { testID?: string }).testID),
        measure() {},
        measureInWindow() {},
      }),
    }
  )
  const press = (id: string, key: string) =>
    act(() =>
      page.getByTestId(id).props.onKeyDown({
        nativeEvent: { key },
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
      })
    )
  press('opener', 'ArrowDown')
  expect(opened).toHaveBeenCalledWith(
    true,
    expect.objectContaining({ reason: 'keyboard' })
  )
  press('first', 'End')
  expect(active).toHaveBeenLastCalledWith(
    'c',
    expect.objectContaining({ reason: 'keyboard' })
  )
  expect(focus).toHaveBeenLastCalledWith('last')
  press('last', 'Home')
  expect(active).toHaveBeenLastCalledWith(
    'b',
    expect.objectContaining({ reason: 'keyboard' })
  )
  expect(focus).toHaveBeenLastCalledWith('first')
})
