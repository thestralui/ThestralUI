import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
import { XGroup } from '@thestralui/ui/components/layout/group/index'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('reversing the group axis moves the connected edges', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <XGroup flexDirection="column-reverse">
            <XGroup.Item>
              <View testID="a" />
            </XGroup.Item>
            <XGroup.Item>
              <View testID="b" />
            </XGroup.Item>
          </XGroup>
        </ThestralUIProvider>
      )
    })
    expect(tree.root.find((node) => node.props.testID === 'a').props.borderTopWidth).toBe(
      0
    )
    expect(
      tree.root.find((node) => node.props.testID === 'b').props.borderBottomRightRadius
    ).toBe(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})
