import './configure'
import { Menu as Compound } from '@thestralui/ui/components/overlays/menu/index'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { type ReactNode } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import type { ExpoMenuViewProps } from '../../packages/thestralui/src/setup/native/expoUIMenuAdapter'

let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
function menu() {
  const host = vi.fn((_props: ExpoMenuViewProps) => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: host }))
  const { Menu } = createNativeMenu('Menu')
  async function actions(content: ReactNode) {
    await act(async () => {
      tree = create(
        <Menu>
          <Menu.Trigger>
            <View />
          </Menu.Trigger>
          <Menu.Content>{content}</Menu.Content>
        </Menu>
      )
    })
    return host.mock.lastCall![0]
  }
  return { Menu, actions }
}
test('direct string items and compound section and command titles retain their text', async () => {
  const { Menu, actions } = menu()
  const { actions: rows } = await actions(
    <>
      <Menu.Item key="save">Save</Menu.Item>
      <Menu.Group>
        <Compound.Label>Folder {2}</Compound.Label>
        <Menu.Item key="move">
          <Menu.ItemTitle>Move {3} files</Menu.ItemTitle>
        </Menu.Item>
      </Menu.Group>
    </>
  )
  expect(rows.map((x) => x.title)).toEqual(['Save', 'Folder 2'])
  expect(rows[1].subactions![0].title).toBe('Move 3 files')
})
test('empty groups and submenus never turn into tappable commands', async () => {
  const { Menu, actions } = menu()
  const { actions: rows } = await actions(
    <>
      <Menu.Group>
        <Menu.Label>Empty</Menu.Label>
      </Menu.Group>
      <Menu.Sub>
        <Menu.SubTrigger key="name">Nothing</Menu.SubTrigger>
        <Menu.SubContent>{null}</Menu.SubContent>
      </Menu.Sub>
      <Menu.Item key="real">Real</Menu.Item>
    </>
  )
  expect(rows.map((x) => x.id)).toEqual(['real'])
})
test('mixed checkboxes preserve the previous state and select all on activation', async () => {
  const { Menu, actions } = menu()
  const checked = vi.fn(),
    value = vi.fn()
  const props = await actions(
    <>
      <Menu.CheckboxItem key="value" value="mixed" onValueChange={value}>
        All
      </Menu.CheckboxItem>
      <Compound.CheckboxItem
        key="checked"
        checked="indeterminate"
        onCheckedChange={checked}
      >
        All
      </Compound.CheckboxItem>
    </>
  )
  expect(props.actions.map((x) => x.state)).toEqual(['mixed', 'mixed'])
  for (const { id } of props.actions) props.onPressAction!({ nativeEvent: { event: id } })
  expect(value).toHaveBeenCalledExactlyOnceWith('on', 'mixed')
  expect(checked).toHaveBeenCalledExactlyOnceWith(true)
})

test('Expo invokes both checkbox handlers and keeps the menu open', async () => {
  const { Menu, actions } = menu()
  const selected = vi.fn(),
    changed = vi.fn()
  const props = await actions(
    <Menu.CheckboxItem
      key="pin"
      {...{ onSelect: selected, preventCloseOnSelect: true }}
      checked={false}
      onCheckedChange={changed}
    >
      Pin
    </Menu.CheckboxItem>
  )
  props.onPressAction!({ nativeEvent: { event: 'pin' } })
  expect(props.actions[0]).toMatchObject({ preventCloseOnSelect: true })
  expect(selected).toHaveBeenCalledOnce()
  expect(changed).toHaveBeenCalledExactlyOnceWith(true)
})
test('SwiftUI distinguishes destructive checks and disables automatic dismissal on request', async () => {
  const { createExpoUIMenuView } =
    await import('../../packages/thestralui/src/setup/native/expoUIMenuView')
  const box = ({ children }: { children?: ReactNode }) => <>{children}</>
  const Button = vi.fn(() => null)
  const View = createExpoUIMenuView({
    swiftUI: {
      Host: box,
      RNHostView: box,
      Menu: box,
      Section: box,
      ContextMenu: Object.assign(box, { Trigger: box, Items: box }),
      Toggle: () => null,
      Button,
    },
    modifiers: { disabled: (v) => v, menuActionDismissBehavior: (v: string) => v },
  })
  await act(async () => {
    tree = create(
      <View
        actions={[
          {
            id: 'del',
            title: 'Delete',
            state: 'on',
            attributes: { destructive: true },
            preventCloseOnSelect: true,
          },
        ]}
      />
    )
  })
  expect(tree.root.findByType(Button).props).toMatchObject({
    role: 'destructive',
    modifiers: ['disabled'],
  })
})
