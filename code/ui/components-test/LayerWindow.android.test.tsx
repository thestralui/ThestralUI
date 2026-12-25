import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { Portal, PortalProvider } from '@thestralui/portal'
import { Sheet } from '@thestralui/sheet'
import { Modal } from 'react-native'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { MaterialSheet } from '../sheet/src/materialSheet.native'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android' },
  Modal: 'Modal',
  StatusBar: 'StatusBar',
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
test('Back on the drawn sheet delegates to its state owner', async () => {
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
  await act(async () => tree.root.findByType(Modal).props.onRequestClose())
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
})

test('a nested portal stays inside the React Native modal window', async () => {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <Portal accessibilityViewIsModal>
            <Portal>
              <View testID="inner" />
            </Portal>
          </Portal>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  const host = tree.root.findByType(Modal)
  expect(
    host.findAll((n) => typeof n.type === 'string' && n.props.testID === 'inner')
  ).toHaveLength(1)
})
test('a nested portal stays inside the Material sheet window', async () => {
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <MaterialSheet
            open
            Host={Host}
            position={0}
            snapPoints={[{ type: 'percent', value: 80 }]}
            onDismiss={vi.fn()}
            onOpenChange={vi.fn()}
            onPositionChange={vi.fn()}
          >
            <Portal>
              <View testID="inner" />
            </Portal>
          </MaterialSheet>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  expect(
    tree.root
      .findByType(Host)
      .findAll((n) => typeof n.type === 'string' && n.props.testID === 'inner')
  ).toHaveLength(1)
})

test('a locked Material sheet has no grabber and reports the three-stop limit', async () => {
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  const warn = vi.spyOn(console, 'warn')
  const change = vi.fn()
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <MaterialSheet
            open
            disableDrag
            Host={Host}
            position={1}
            snapPoints={[100, 80, 60, 40].map((value) => ({
              type: 'percent' as const,
              value,
            }))}
            onDismiss={vi.fn()}
            onOpenChange={vi.fn()}
            onPositionChange={change}
          >
            <View />
          </MaterialSheet>
        </ThestralUIProvider>
      )
    })
    expect.soft(tree.root.findByType(Host).props.prefersGrabberVisible).toBe(false)
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/three.*snap points/i))
    const host = tree.root.findByType(Host)
    expect(host.props.detents).toEqual([0.4, 0.8, 1])
    expect(host.props.initialDetentIndex).toBe(1)
    act(() => host.props.onDetentChanged({ nativeEvent: { index: 0 } }))
    expect(change).toHaveBeenCalledExactlyOnceWith(3)
  } finally {
    warn.mockRestore()
  }
})

test('a repeated Material stop does not count against the three distinct heights', async () => {
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  const warn = vi.spyOn(console, 'warn')
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <MaterialSheet
            open
            Host={Host}
            position={2}
            snapPoints={[100, 80, 80, 40].map((value) => ({
              type: 'percent' as const,
              value,
            }))}
            onDismiss={vi.fn()}
            onOpenChange={vi.fn()}
            onPositionChange={vi.fn()}
          >
            <View />
          </MaterialSheet>
        </ThestralUIProvider>
      )
    })
    expect(tree.root.findByType(Host).props.detents).toEqual([0.4, 0.8, 1])
    expect(warn).not.toHaveBeenCalledWith(expect.stringMatching(/three.*snap points/i))
  } finally {
    warn.mockRestore()
  }
})
