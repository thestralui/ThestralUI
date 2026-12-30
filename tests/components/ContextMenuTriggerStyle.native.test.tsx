import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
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

test('drawn context menu communicates disabled and expanded states to the native reader', async () => {
  let renderer: TestRenderer.ReactTestRenderer
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <ContextMenu open={open}>
        <ContextMenu.Trigger
          testID="state"
          disabled={!open}
          accessibilityState={{ busy: true }}
        >
          <View />
        </ContextMenu.Trigger>
      </ContextMenu>
    </ThestralUIProvider>
  )
  await act(async () => {
    renderer = TestRenderer.create(scene(false))
  })
  try {
    const state = () =>
      renderer!.root.find(
        (node) => isNativeHost(node, 'View') && node.props.testID === 'state'
      ).props.accessibilityState
    expect(state()).toMatchObject({ disabled: true, expanded: false, busy: true })
    await act(async () => renderer!.update(scene(true)))
    expect(state()).toMatchObject({ expanded: true, busy: true })
    expect(state().disabled).not.toBe(true)
  } finally {
    await act(async () => renderer!.unmount())
  }
})
