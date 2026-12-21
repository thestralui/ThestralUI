import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import { ContextMenu } from '@thestralui/context-menu'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('cross-platform context menu preserves native trigger style (#4245)', async () => {
  let renderer: TestRenderer.ReactTestRenderer
  await act(async () => {
    renderer = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <ContextMenu>
          <ContextMenu.Trigger testID="styled-trigger" style={{ width: 123 }}>
            <View />
          </ContextMenu.Trigger>
        </ContextMenu>
      </ThestralUIProvider>
    )
  })
  try {
    const trigger = renderer!.root.findAll(
      (node) => isNativeHost(node, 'View') && node.props.testID === 'styled-trigger'
    )
    expect(trigger).toHaveLength(1)
    const style = Object.assign({}, ...[trigger[0].props.style].flat(Infinity))
    expect(style.width).toBe(123)
  } finally {
    await act(async () => renderer!.unmount())
  }
})
