import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import Renderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test.each([undefined, 0.8])(
  'a group without a query container restores opacity %s after layout',
  async (initialOpacity) => {
    const onLayout = vi.fn()
    let tree!: Renderer.ReactTestRenderer
    await act(async () => {
      tree = Renderer.create(
        <ThestralUIProvider config={config}>
          <View
            opacity={initialOpacity}
            group="row"
            untilMeasured="hide"
            testID="row"
            onLayout={onLayout}
          >
            <View />
          </View>
        </ThestralUIProvider>
      )
    })
    try {
      const host = () => tree.root.findAllByProps({ testID: 'row' }).at(-1)!
      const opacity = () =>
        Object.assign({}, ...[host().props.style].flat(Infinity)).opacity
      expect(opacity()).toBe(0)
      await act(async () => {
        host().props.onLayout({
          nativeEvent: { layout: { width: 123, height: 23, x: 0, y: 0 } },
        })
      })
      expect(onLayout).toHaveBeenCalledOnce()
      expect(opacity()).toBe(initialOpacity)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)
