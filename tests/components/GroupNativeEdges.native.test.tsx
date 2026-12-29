import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
import { XGroup } from '@thestralui/ui/components/layout/group/index'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('outer native controls retain rounded edges across empty and non-item slots', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <XGroup>
            <XGroup.Item>{null}</XGroup.Item>
            <XGroup.Item>
              <View testID="item" />
            </XGroup.Item>
            <View />
          </XGroup>
        </ThestralUIProvider>
      )
    })
    const item = tree.root.find((node) => node.props.testID === 'item')
    expect(item.props.borderLeftWidth).toBeUndefined()
    expect(item.props.borderTopRightRadius).toBeUndefined()
  } finally {
    await act(async () => tree?.unmount())
  }
})
