import { createNativeMenu } from '@thestralui/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from '@thestralui/native'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  const registry = (globalThis as any).expo.modules
  vi.stubGlobal('expo', {
    modules: {
      ...registry,
      ExpoUI: {},
      ThestralMaterialControls: {
        ...registry.ThestralMaterialControls,
        commandMenus: true,
      },
    },
  })
})

test('a linked ExpoUI installation keeps its configured context menu host', async () => {
  const MenuView = vi.fn(() => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
  const { Menu } = createNativeMenu('ContextMenu')
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <Menu>
        <Menu.Trigger>
          <View />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="save" textValue="Save">
            Save
          </Menu.Item>
        </Menu.Content>
      </Menu>
    )
  })
  expect(MenuView).toHaveBeenCalledOnce()
  await act(async () => tree.unmount())
})
