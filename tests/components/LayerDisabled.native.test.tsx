import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { Button } from 'thestralui'
import type { ReactNode } from 'react'
import { Alert, View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { createExpoUIMenuView } from '../../packages/thestralui/src/setup/native/expoUIMenuView'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Alert: { alert: vi.fn() },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
  vi.clearAllMocks()
})

test('a native alert cannot offer disabled actions, including disabled slotted targets', async () => {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <AlertDialog native defaultOpen>
          <AlertDialog.Title>Remove?</AlertDialog.Title>
          <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
          <AlertDialog.Action disabled>Save</AlertDialog.Action>
          <AlertDialog.Destructive asChild>
            <Button disabled>Delete</Button>
          </AlertDialog.Destructive>
        </AlertDialog>
      </ThestralUIProvider>
    )
  })
  expect(vi.mocked(Alert.alert).mock.calls[0][2]?.map((b) => b.text)).toEqual(['Cancel'])
})

test('a disabled trigger stays visible without attaching a native menu recognizer', async () => {
  const MenuView = vi.fn(() => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
  await act(async () => {
    tree = create(
      <Menu native>
        <Menu.Trigger disabled>
          <View testID="trigger" />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="remove" textValue="Remove">
            Remove
          </Menu.Item>
        </Menu.Content>
      </Menu>
    )
  })
  expect(MenuView).not.toHaveBeenCalled()
  expect(tree.root.findByType(View).props.testID).toBe('trigger')
})

test('the SwiftUI menu itself receives the disabled modifier for a disabled submenu', async () => {
  const host = ({ children }: { children?: ReactNode }) => <>{children}</>
  const submenu = ({ children }: { children?: ReactNode }) => <>{children}</>
  const MenuView = createExpoUIMenuView({
    swiftUI: {
      Host: host,
      Menu: submenu,
      Button: host,
      Section: host,
      Toggle: host,
      RNHostView: host,
      ContextMenu: Object.assign(host, { Trigger: host, Items: host }),
    },
    modifiers: { disabled: (value) => ({ disabled: value }) },
  })
  await act(async () => {
    tree = create(
      <MenuView
        actions={[
          {
            id: 'tools',
            title: 'Tools',
            attributes: { disabled: true },
            subactions: [{ id: 'cut', title: 'Cut' }],
          },
        ]}
      />
    )
  })
  expect(tree.root.findByProps({ label: 'Tools' }).props.modifiers).toEqual([
    { disabled: true },
  ])
})
