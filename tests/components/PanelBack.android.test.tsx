import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { PortalProvider } from 'thestralui/unstyled'
import { getNativeCapabilities } from 'thestralui/styling'
import { Modal } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android' },
  Modal: 'Modal',
  AccessibilityInfo: { sendAccessibilityEvent: vi.fn() },
  findNodeHandle: (node: { id?: string }) => (node.id === 'return' ? 35 : 40),
  StatusBar: 'StatusBar',
  BackHandler: { addEventListener: () => ({ remove() {} }) },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('Android window Back offers the dialog escape event before dismissal', async () => {
  let tree!: ReactTestRenderer
  const before = vi.fn((details: { cancel: () => void }) => details.cancel()),
    close = vi.fn()
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <PortalProvider>
            <Dialog open onOpenChange={close}>
              <Dialog.Portal>
                <Dialog.Content onEscapeKeyDown={before}>
                  <View />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    await act(async () => tree.root.findByType(Modal).props.onRequestClose())
    expect(before).toHaveBeenCalledOnce()
    expect(close).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('closing a drawn dialog moves the Android accessibility cursor to its trigger', async () => {
  let tree!: ReactTestRenderer
  const module = getNativeCapabilities().modules.ThestralMaterial
  const previous = module.requestReaderFocus
  const read = vi.fn(async () => true)
  module.requestReaderFocus = read
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <PortalProvider>
        <Dialog open={open}>
          <Dialog.Trigger testID="return">
            <View />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content testID="card">
              <View />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </PortalProvider>
    </ThestralUIProvider>
  )
  try {
    await act(async () => {
      tree = create(scene(true), {
        createNodeMock: (n) => ({
          id: (n.props as { testID?: string }).testID,
          focus() {},
        }),
      })
    })
    await act(async () => tree.update(scene(false)))
    expect(read).toHaveBeenCalledWith(35)
  } finally {
    module.requestReaderFocus = previous
    await act(async () => tree?.unmount())
  }
})
