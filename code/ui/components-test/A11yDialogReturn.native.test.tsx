import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { useNativeFocusReturn } from '../dialog/src/useNativeFocusReturn.native'

const sendAccessibilityEvent = vi.hoisted(() => vi.fn())
vi.mock('react-native', async (original) => ({
  ...(await original<typeof import('react-native')>()),
  AccessibilityInfo: { sendAccessibilityEvent },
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
