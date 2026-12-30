import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
import { XGroup } from '@thestralui/ui/components/layout/group/index'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('fragment and array children participate in the disabled group', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <XGroup disabled>
            <XGroup.Item>
              <>
                <View testID="a" />
                <View testID="b" />
              </>
            </XGroup.Item>
            <XGroup.Item>{[<View key="c" testID="c" />]}</XGroup.Item>
          </XGroup>
        </ThestralUIProvider>
      )
    })
    for (const id of ['a', 'b', 'c']) {
      const el = tree.root.find((node) => node.props.testID === id)
      expect(el.props.disabled).toBe(true)
    }
  } finally {
    await act(async () => tree?.unmount())
  }
})
