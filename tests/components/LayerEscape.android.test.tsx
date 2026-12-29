import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { PortalProvider } from 'thestralui/unstyled'
import { Modal } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android' },
  Modal: 'Modal',
  StatusBar: 'StatusBar',
  BackHandler: { addEventListener: () => ({ remove() {} }) },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
test('a drawn modal dialog owns an isolated Android window and consumes Back while locked', async () => {
  const change = vi.fn()
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Dialog open cancelable={false} onOpenChange={change}>
            <Dialog.Portal>
              <Dialog.Content>
                <View testID="panel" />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  const host = tree.root.findByType(Modal)
  expect(host.findByProps({ testID: 'panel' })).toBeDefined()
  await act(async () => host.props.onRequestClose())
  expect(change).not.toHaveBeenCalled()
})

test.each([false, true])(
  'Back inside an Android modal reaches its popover first, locked=%s',
  async (locked) => {
    const outer = vi.fn(),
      inner = vi.fn()
    const scene = (open: boolean) => (
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Dialog open onOpenChange={outer}>
            <Dialog.Portal>
              <Dialog.Content>
                <Popover
                  scope="nested"
                  open={open}
                  disableDismissable={locked}
                  onOpenChange={inner}
                  native={false}
                >
                  <Popover.Trigger scope="nested" testID="trigger" />
                  <Popover.Content scope="nested">
                    <View testID="child" />
                  </Popover.Content>
                </Popover>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>
        </PortalProvider>
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene(true))
    })
    const host = tree.root.findByType(Modal)
    expect(host.findByProps({ testID: 'child' })).toBeDefined()
    await act(async () => host.props.onRequestClose())
    expect(outer).not.toHaveBeenCalled()
    expect(inner).toHaveBeenCalledTimes(locked ? 0 : 1)
    await act(async () => tree.update(scene(false)))
    await act(async () => host.props.onRequestClose())
    expect(outer).toHaveBeenCalledExactlyOnceWith(false)
  }
)
