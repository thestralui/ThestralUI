import { createNativeMenu } from '@thestralui/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from '@thestralui/native'
import { type ReactNode, Children, isValidElement } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ExpoMenuViewProps } from '../../core/native/src/expoUIMenuAdapter'

vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
})
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
test('Zeego invokes both checkbox handlers and keeps the menu open', async () => {
  const selected = vi.fn(),
    changed = vi.fn()
  const host = vi.fn((_props: ExpoMenuViewProps) => null)
  const adapter = createExpoUIMenuAdapter({ MenuView: host })
  const Root = vi.fn((_props: { children?: ReactNode }) => null)
  registerNativeMenuAdapter({
    ...adapter,
    name: 'zeego',
    Menu: { ...adapter.Menu, Root },
  })
  const { Menu } = createNativeMenu('Menu')
  await act(async () => {
    tree = create(
      <Menu>
        <Menu.Trigger>
          <View />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.CheckboxItem
            key="pin"
            checked={false}
            {...{ onSelect: selected, preventCloseOnSelect: true }}
            onCheckedChange={changed}
          >
            Pin
          </Menu.CheckboxItem>
        </Menu.Content>
      </Menu>
    )
  })
  const content = Children.toArray(Root.mock.lastCall![0].children)[1]
  if (!isValidElement<{ children: ReactNode }>(content)) throw Error('missing panel')
  const row = Children.toArray(content.props.children)[0]
  if (!isValidElement<{ onSelect: () => void; shouldDismissMenuOnSelect: boolean }>(row))
    throw Error('missing action')
  row.props.onSelect()
  expect(row.props.shouldDismissMenuOnSelect).toBe(false)
  expect(selected).toHaveBeenCalledOnce()
  expect(changed).toHaveBeenCalledExactlyOnceWith(true)
})
test('legacy iOS dropdowns enumerate inline groups like their sibling commands', async () => {
  const host = vi.fn((_props: ExpoMenuViewProps) => null)
  const adapter = createExpoUIMenuAdapter({ MenuView: host })
  registerNativeMenuAdapter({ ...adapter, name: 'zeego' })
  const { Menu } = createNativeMenu('Menu')
  await act(async () => {
    tree = create(
      <Menu>
        <Menu.Trigger>
          <View />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="first" textValue="First">
            First
          </Menu.Item>
          <Menu.Group>
            <Menu.Item key="a" textValue="A">
              A
            </Menu.Item>
            <Menu.Item key="b" textValue="B">
              B
            </Menu.Item>
          </Menu.Group>
          <Menu.Item key="last" textValue="Last">
            Last
          </Menu.Item>
        </Menu.Content>
      </Menu>
    )
  })
  const rows = host.mock.lastCall![0].actions
  expect(rows.map((r) => r.title)).toEqual(['Last', '', 'First'])
  expect(rows[1].subactions!.map((r) => r.title)).toEqual(['B', 'A'])
})
