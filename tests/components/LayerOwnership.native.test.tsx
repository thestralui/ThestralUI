import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { PortalProvider } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { Alert, Keyboard } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  Alert: { alert: vi.fn() },
  Keyboard: {
    metrics: () => ({ height: 270 }),
    dismiss: vi.fn(),
    addListener: () => ({ remove() {} }),
  },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
  vi.clearAllMocks()
})
test('closing the owner invalidates the outstanding OS alert actions', async () => {
  const action = vi.fn()
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <AlertDialog native open={open}>
        <AlertDialog.Title>Remove?</AlertDialog.Title>
        <AlertDialog.Destructive onPress={action}>Delete</AlertDialog.Destructive>
      </AlertDialog>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene(true))
  })
  const press = vi.mocked(Alert.alert).mock.calls[0][2]![0].onPress!
  await act(async () => tree.update(scene(false)))
  await act(async () => press())
  expect(action).not.toHaveBeenCalled()
})

test('a closed sheet ignores the keyboard until it has actually opened and closed', async () => {
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Sheet moveOnKeyboardChange open={open}>
        <Sheet.Container />
      </Sheet>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene(false))
  })
  expect(Keyboard.dismiss).not.toHaveBeenCalled()
  await act(async () => tree.update(scene(true)))
  await act(async () => tree.update(scene(false)))
  expect(Keyboard.dismiss).toHaveBeenCalledOnce()
})

test.each([true, false])(
  'drawn popover outside press respects disableDismissable=%s',
  async (locked) => {
    const change = vi.fn()
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <PortalProvider>
            <Popover
              native={false}
              scope="trip"
              open
              disableDismissable={locked}
              onOpenChange={change}
            >
              <Popover.Trigger scope="trip" testID="launcher" />
              <Popover.Content scope="trip">
                <View testID="panel" />
              </Popover.Content>
            </Popover>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    const backdrop = tree.root
      .findAll(
        (n) => n.props.position === 'absolute' && n.props.inset === 0 && n.props.onPress
      )
      .at(-1)
    if (backdrop) await act(async () => backdrop.props.onPress({}))
    expect(change).toHaveBeenCalledTimes(locked ? 0 : 1)
  }
)

test('a drawn modal menu isolates its portal while the menu is open', async () => {
  const { Menu } = await import('@thestralui/ui/components/overlays/menu/index')
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Menu native={false} open modal>
            <Menu.Trigger>
              <View />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content>
                <Menu.Item key="save">Save</Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  expect(
    tree.root.findAll(
      (n) => typeof n.type === 'string' && n.props.accessibilityViewIsModal
    )
  ).toHaveLength(1)
})
