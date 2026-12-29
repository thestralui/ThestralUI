import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  Dialog,
  type DialogContentProps,
} from '@thestralui/ui/components/overlays/dialog/index'
import { PortalProvider } from 'thestralui/unstyled'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { useNativeFocusReturn } from '@thestralui/ui/components/overlays/dialog/use-native-focus-return.native'

const sendAccessibilityEvent = vi.hoisted(() => vi.fn())
vi.mock('react-native', async (original) => ({
  ...(await original<typeof import('react-native')>()),
  AccessibilityInfo: { sendAccessibilityEvent },
  BackHandler: { addEventListener: () => ({ remove() {} }) },
}))

test('closing the native Dialog restores screen-reader focus to the trigger', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const launcher = { focus() {} }
  function fixture(open: boolean) {
    return (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Dialog open={open}>
          <Dialog.Trigger testID="launcher" />
          <Dialog.Content>
            <Dialog.Title>設定</Dialog.Title>
          </Dialog.Content>
        </Dialog>
      </ThestralUIProvider>
    )
  }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(fixture(false), {
        createNodeMock: (node) =>
          typeof node.props === 'object' &&
          node.props !== null &&
          'testID' in node.props &&
          node.props.testID === 'launcher'
            ? launcher
            : null,
      })
    })
    expect(sendAccessibilityEvent).not.toHaveBeenCalled()
    await act(async () => tree.update(fixture(true)))
    expect(sendAccessibilityEvent).not.toHaveBeenCalled()
    await act(async () => tree.update(fixture(false)))
    expect(sendAccessibilityEvent).toHaveBeenCalledExactlyOnceWith(launcher, 'focus')
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('closing after the native Dialog trigger unmounts does not send a focus event', async () => {
  sendAccessibilityEvent.mockClear()
  const trigger = { current: null }
  function DetachedTrigger({ open }: { open: boolean }) {
    useNativeFocusReturn(open, trigger)
    return null
  }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(<DetachedTrigger open />)
    })
    await act(async () => tree.update(<DetachedTrigger open={false} />))
    expect(sendAccessibilityEvent).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree?.unmount())
  }
})

test.each([
  ['Dialog', Dialog],
  ['AlertDialog', AlertDialog],
] as const)(
  'drawn %s lets the owner cancel focus return for one opening',
  async (_, Root) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const launcher = { focus() {} }
    const cancel = vi.fn((event: { cancel(): void }) => event.cancel())
    const allow = vi.fn()
    const scene = (
      open: boolean,
      onCloseAutoFocus: DialogContentProps['onCloseAutoFocus'] = allow
    ) => (
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Root open={open}>
            <Root.Trigger testID="launcher" />
            <Root.Portal>
              <Root.Content onCloseAutoFocus={onCloseAutoFocus}>
                <Root.Title>Edit trip</Root.Title>
              </Root.Content>
            </Root.Portal>
          </Root>
        </PortalProvider>
      </ThestralUIProvider>
    )
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(scene(true), {
          createNodeMock: ({ props }) =>
            (props as { testID?: string }).testID === 'launcher' ? launcher : null,
        })
      })
      await act(async () => tree.update(scene(true, cancel)))
      expect(cancel).not.toHaveBeenCalled()
      sendAccessibilityEvent.mockClear()
      await act(async () => tree.update(scene(false, cancel)))
      expect(cancel).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ reason: 'focus-out' })
      )
      expect(allow).not.toHaveBeenCalled()
      expect(sendAccessibilityEvent).not.toHaveBeenCalled()

      await act(async () => tree.update(scene(true)))
      await act(async () => tree.update(scene(false)))
      expect(allow).toHaveBeenCalledOnce()
      expect(sendAccessibilityEvent).toHaveBeenCalledExactlyOnceWith(launcher, 'focus')
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test.each(['return', 'reopen', 'replace', 'detach', 'unmount'] as const)(
  'drawn Dialog waits for the collapsed Fabric trigger before returning VoiceOver focus (%s)',
  async (action) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const launcher = { isConnected: true }
    const replacement = { isConnected: true }
    const scene = (open: boolean, id = 'launcher') => (
      <ThestralUIProvider config={config}>
        <Dialog open={open}>
          <Dialog.Trigger key={id} testID={id} />
          <Dialog.Content>
            <Dialog.Title>Nested editor</Dialog.Title>
          </Dialog.Content>
        </Dialog>
      </ThestralUIProvider>
    )
    const frames = new Map<number, () => void>()
    let id = 0
    let tree!: ReturnType<typeof create>
    try {
      vi.stubGlobal('requestAnimationFrame', (next: () => void) => {
        frames.set(++id, next)
        return id
      })
      vi.stubGlobal('cancelAnimationFrame', (key: number) => frames.delete(key))
      await act(async () => {
        tree = create(scene(true), {
          createNodeMock: ({ props }) => {
            const tag = (props as { testID?: string }).testID
            return tag === 'launcher'
              ? launcher
              : tag === 'replacement'
                ? replacement
                : null
          },
        })
      })
      sendAccessibilityEvent.mockClear()
      await act(async () => tree.update(scene(false)))
      expect(sendAccessibilityEvent).not.toHaveBeenCalled()
      if (action === 'reopen') await act(async () => tree.update(scene(true)))
      if (action === 'replace')
        await act(async () => tree.update(scene(false, 'replacement')))
      if (action === 'detach') launcher.isConnected = false
      if (action === 'unmount') await act(async () => tree.unmount())
      await act(async () => {
        for (const next of frames.values()) next()
      })
      if (action === 'return') {
        expect(sendAccessibilityEvent).toHaveBeenCalledExactlyOnceWith(launcher, 'focus')
      } else {
        expect(sendAccessibilityEvent).not.toHaveBeenCalled()
      }
    } finally {
      await act(async () => tree?.unmount())
      vi.unstubAllGlobals()
    }
  }
)
