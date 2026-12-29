import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI, View } from 'thestralui/styling'
import { Toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, create } from 'react-test-renderer'
import { afterAll, expect, test, vi } from 'vitest'

const restoreListener = vi.hoisted(() => {
  const area = require('react-native-safe-area-context')
  const original = area.SafeAreaListener
  area.SafeAreaListener = 'safe-area-listener'
  return () => {
    area.SafeAreaListener = original
  }
})
afterAll(restoreListener)
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return { ...native, Platform: { ...native.Platform, OS: 'android' } }
})

test('an inline Android viewport follows taskbar changes without adding a second tab inset', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Toast position="bottom-center">
          <Toast.Viewport testID="notice" portalToRoot={false} offset={16}>
            <View testID="action" />
          </Toast.Viewport>
        </Toast>
      </ThestralUIProvider>
    )
  })
  try {
    const listener = tree.root.findByType('safe-area-listener' as never)
    for (const bottom of [56, 0, 24]) {
      await act(async () => listener.props.onChange({ insets: { bottom } }))
      const viewport = tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'notice'
      )
      const style = Object.assign({}, ...[viewport.props.style].flat(Infinity))
      expect(style).toMatchObject({ bottom, marginBottom: 16 })
    }
  } finally {
    await act(async () => tree.unmount())
  }
})
