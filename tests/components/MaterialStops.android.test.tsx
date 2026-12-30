import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { MaterialSheet } from '@thestralui/ui/components/overlays/sheet/material-sheet.native'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const window = vi.hoisted(() => ({ width: 390, height: 800, scale: 2, fontScale: 1 }))
vi.hoisted(() => vi.stubGlobal('expo', { modules: { ThestralMaterial: {} } }))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android', Version: 34 },
  Dimensions: { get: () => window, addEventListener: () => ({ remove() {} }) },
  useWindowDimensions: () => window,
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
const Host = ({ children }: FormSheetProps) => <>{children}</>
async function open(mixed = false) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <MaterialSheet
          Host={Host}
          open
          showsGrabber={false}
          moveOnKeyboardChange
          position={0}
          snapPoints={
            mixed ? [{ type: 'fit' }, { type: 'percent', value: 75 }] : [{ type: 'fit' }]
          }
          onOpenChange={vi.fn()}
          onPositionChange={vi.fn()}
          onDismiss={vi.fn()}
        >
          <View testID="body" height={240} />
        </MaterialSheet>
      </ThestralUIProvider>
    )
  })
}
test('fit detents shrink to the available keyboard viewport', async () => {
  await open()
  const anchor = tree.root.findByType('MaterialSheetBackdropAnchor' as never)
  expect(anchor.props.avoidKeyboard).toBe(true)
  await act(async () => anchor.props.onKeyboardViewport({ nativeEvent: { height: 240 } }))
  expect(tree.root.findByType('MaterialSheetFrame' as never).props.style.maxHeight).toBe(
    240
  )
})
test('mixed fit detents use the natural height of the content', async () => {
  await open(true)
  const probe = tree.root.find(
    (n) =>
      typeof n.type === 'string' &&
      n.props.onLayout &&
      n.findAllByProps({ testID: 'body' }).length > 0
  )
  await act(async () =>
    probe.props.onLayout({ nativeEvent: { layout: { width: 390, height: 240 } } })
  )
  expect(tree.root.findByType(Host).props.detents).toEqual([0.3, 0.75])
})
