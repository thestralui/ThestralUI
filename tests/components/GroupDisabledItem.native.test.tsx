import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
import { XGroup } from '@thestralui/ui/components/layout/group/index'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('an enabled parent preserves disabled forwarded onto Group.Item', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <XGroup disabled={false}>
            <XGroup.Item {...{ disabled: true }}>
              <View testID="a" />
            </XGroup.Item>
          </XGroup>
        </ThestralUIProvider>
      )
    })
    expect(tree.root.find((node) => node.props.testID === 'a').props.disabled).toBe(true)
  } finally {
    await act(async () => tree?.unmount())
  }
})
