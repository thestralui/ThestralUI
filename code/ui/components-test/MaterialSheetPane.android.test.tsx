import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, Text, ThestralUIProvider } from '@thestralui/core'
import { act, create } from 'react-test-renderer'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { expect, test, vi } from 'vitest'

test('Material sheet names its pane without repeating the heading as a focusable container', async () => {
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: (_module: string, name: string) => name }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterial: {
        sheetBackdropBoundsAvailable: true,
        sheetPaneTitleAvailable: true,
      },
    },
  })
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  let tree!: ReturnType<typeof create>
  try {
    const { MaterialSheet } = await import('../sheet/src/materialSheet.native')
    const scene = (title?: string) => (
      <ThestralUIProvider config={config}>
        <MaterialSheet
          Host={Host}
          open
          position={0}
          snapPoints={[{ type: 'percent', value: 100 }]}
          onOpenChange={vi.fn()}
          onPositionChange={vi.fn()}
          onDismiss={vi.fn()}
          aria-label={title}
        >
          <Text accessibilityRole="header">{title}</Text>
        </MaterialSheet>
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene('Payment'))
    })
    const anchor = () => tree.root.findByType('MaterialSheetBackdropAnchor' as any)
    const host = anchor()
    const updateTitle = (title?: string) => act(async () => tree.update(scene(title)))
    for (const title of ['Payment', 'Receipt', undefined]) {
      await updateTitle(title)
      expect(anchor()).toBe(host)
      expect(anchor().props.paneTitle).toBe(title)
      const frame = tree.root.find(
        (node) => typeof node.type === 'string' && node.props.accessibilityViewIsModal
      )
      expect(frame.props.accessibilityLabel).toBeUndefined()
    }
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})
