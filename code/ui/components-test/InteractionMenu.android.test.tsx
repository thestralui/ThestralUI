import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { Text, ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { ContextMenu, SelectableText } from '@thestralui/glass/action'
import { PortalProvider } from '@thestralui/portal'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('an Android hold opens the drawn actions while the text stays selectable', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const save = vi.fn()
  let tree: TestRenderer.ReactTestRenderer | undefined
  vi.useFakeTimers()
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <PortalProvider shouldAddRootHost>
            <ContextMenu
              items={[{ id: 'save', title: 'Save', onPress: save }]}
              testID="venue"
            >
              <Text>Venue</Text>
            </ContextMenu>
            <SelectableText testID="address">Lantern Quarter</SelectableText>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    expect(
      tree!.root.findAll(
        (n) =>
          typeof n.type === 'string' && n.props.testID === 'address' && n.props.selectable
      )
    ).toHaveLength(1)
    const node = tree!.root.findAll(
      (n) => typeof n.type === 'string' && n.props.testID === 'venue'
    )[0]
    await act(async () => {
      node.props.onTouchStart({ nativeEvent: { pageX: 22, pageY: 22 } })
      vi.advanceTimersByTime(550)
    })
    const item = tree!.root.findAll(
      (n) => n.props.testID === 'save' && n.props.onPress
    )[0]
    await act(async () => item.props.onPress())
    expect(save).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
  }
})
