import './configure'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { type ReactNode, Children, isValidElement } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ExpoMenuViewProps } from '../../packages/thestralui/src/setup/native/expoUIMenuAdapter'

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
test('asChild passes through both handlers and both layers of style to Zeego', async () => {
  const original = vi.fn(),
    trigger = vi.fn()
  const adapter = createExpoUIMenuAdapter({ MenuView: () => null })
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
        <Menu.Trigger asChild {...{ style: { width: 120 }, onTouchStart: trigger }}>
          <View style={{ height: 44 }} onTouchStart={original} />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="save">Save</Menu.Item>
        </Menu.Content>
      </Menu>
    )
  })
  const marker = Children.toArray(Root.mock.lastCall![0].children)[0]
  if (!isValidElement<{ onTouchStart: () => void; style: unknown }>(marker))
    throw Error('No trigger')
  marker.props.onTouchStart()
  expect(original).toHaveBeenCalledOnce()
  expect(trigger).toHaveBeenCalledOnce()
  expect(Object.assign({}, ...[marker.props.style].flat(Infinity))).toMatchObject({
    width: 120,
    height: 44,
  })
})
