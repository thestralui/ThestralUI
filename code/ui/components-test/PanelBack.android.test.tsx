import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { PortalProvider } from '@thestralui/portal'
import { Modal } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android' },
  Modal: 'Modal',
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
