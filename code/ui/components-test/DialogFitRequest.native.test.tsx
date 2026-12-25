import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a fitted dialog requests presentation immediately but distinguishes pending layout from an empty body', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Dialog native open>
            <Dialog.Content>
              <View />
            </Dialog.Content>
          </Dialog>
        </ThestralUIProvider>
      )
    })
    const host = () =>
      tree.root.find((node) => isNativeHost(node, 'PresentationContentView'))
    expect(host().props.open).toBe(true)
    expect(host().props.fitHeight).toBeUndefined()
    const viewport = host().find(
      (node) =>
        typeof node.type === 'string' &&
        typeof node.props.onContentSizeChange === 'function'
    )
    for (const height of [0, 148]) {
      await act(async () => viewport.props.onContentSizeChange(320, height))
      expect(host().props).toMatchObject({ open: true, fitHeight: height })
    }
  } finally {
    await act(async () => tree?.unmount())
  }
})
