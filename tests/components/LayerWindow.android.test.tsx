import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Portal, PortalProvider } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { Modal, StyleSheet } from 'react-native'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { MaterialSheet } from '@thestralui/ui/components/overlays/sheet/material-sheet.native'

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
          <Portal accessibilityViewIsModal zIndex={11000}>
            <Portal stackZIndex>
              <View testID="inner" />
            </Portal>
          </Portal>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  const host = tree.root.findByType(Modal)
  // The nested host mounts after the body. A positive z-index on the body
  // hides the popover even when Android reports its text as visible.
  const body = host.find(
    (node) => typeof node.type === 'string' && node.props.accessibilityViewIsModal
  )
  expect(StyleSheet.flatten(body.props.style).zIndex ?? 0).toBe(0)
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

test('a locked Material sheet has no grabber and keeps every requested height', async () => {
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
    expect(warn).not.toHaveBeenCalledWith(expect.stringMatching(/three.*snap points/i))
    const host = tree.root.findByType(Host)
    expect(host.props.detents).toEqual([0.4, 0.8, 1])
    expect(host.props.initialDetentIndex).toBe(1)
    const anchor = tree.root.findByType('MaterialSheetBackdropAnchor' as never)
    expect(anchor.props.snapFractions).toEqual([0.4, 0.6, 0.8, 1])
    expect(anchor.props.selectedDetent).toBe(2)
    // The Screens callback only knows three positions and would report an
    // incorrect index for any additional intermediate stop.
    act(() => host.props.onDetentChanged({ nativeEvent: { index: 1 } }))
    expect(change).not.toHaveBeenCalled()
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

test('the Material bridge reports the authored index for every stop including adjacent middle stops', async () => {
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  const change = vi.fn()
  const scene = (position: number) => (
    <ThestralUIProvider config={config}>
      <MaterialSheet
        open
        Host={Host}
        position={position}
        snapPoints={[92, 80, 65, 45, 20].map((value) => ({ type: 'percent', value }))}
        onDismiss={vi.fn()}
        onOpenChange={vi.fn()}
        onPositionChange={change}
      >
        <View />
      </MaterialSheet>
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = create(scene(0))
  })
  const host = tree.root.findByType(Host)
  const anchor = tree.root.findByType('MaterialSheetBackdropAnchor' as never)
  expect(anchor.props.snapFractions).toEqual([0.2, 0.45, 0.65, 0.8, 0.92])
  const update = (position: number) => act(async () => tree.update(scene(position)))
  for (const position of [1, 2, 3, 4, 3, 2, 1, 0]) {
    await act(async () => {
      host.props.onDetentChanged({ nativeEvent: { index: 1 } })
      anchor.props.onSnap({ nativeEvent: { index: 4 - position } })
    })
    expect(change).toHaveBeenCalledExactlyOnceWith(position)
    change.mockClear()
    await update(position)
    expect(anchor.props.selectedDetent).toBe(4 - position)
    expect(tree.root.findByType(Host)).toBe(host)
  }
})
