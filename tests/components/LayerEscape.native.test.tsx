import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Dismissable } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { PortalProvider } from 'thestralui/unstyled'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
const escape = () =>
  tree.root
    .findAll((n) => typeof n.type === 'string' && !!n.props.onAccessibilityEscape)
    .at(-1)
    ?.props.onAccessibilityEscape()
test('VoiceOver escape on Dismissable can be canceled before dismissal', async () => {
  const dismiss = vi.fn()
  const before = vi.fn((details: { cancel(): void }) => details.cancel())
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <Dismissable onEscapeKeyDown={before} onDismiss={dismiss}>
          <View />
        </Dismissable>
      </ThestralUIProvider>
    )
  })
  await act(async () => escape())
  expect(before).toHaveBeenCalledOnce()
  expect(dismiss).not.toHaveBeenCalled()
})
test('VoiceOver escape dismisses the drawn dialog from its isolated portal', async () => {
  const change = vi.fn()
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Dialog open onOpenChange={change}>
            <Dialog.Portal>
              <Dialog.Content>
                <View />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  expect(
    tree.root.findAll(
      (n) =>
        typeof n.type === 'string' &&
        n.props.accessibilityViewIsModal &&
        !!n.props.onAccessibilityEscape
    )
  ).toHaveLength(1)
  await act(async () => escape())
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
})
test('VoiceOver escape dismisses the drawn sheet', async () => {
  const change = vi.fn()
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Sheet open modal onOpenChange={change}>
            <Sheet.Container />
          </Sheet>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  await act(async () => escape())
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
})
