import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
import { XGroup } from '@thestralui/group'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('a wrapped group starts and ends a new set of joined controls on each line', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <XGroup>
            {['a', 'b', 'c'].map((id) => (
              <XGroup.Item key={id}>
                <View testID={id} />
              </XGroup.Item>
            ))}
          </XGroup>
        </ThestralUIProvider>
      )
    })
    const item = (id: string) => tree.root.find((node) => node.props.testID === id)
    await act(async () => {
      for (const [i, id] of ['a', 'b', 'c'].entries())
        item(id).props.onLayout?.({
          nativeEvent: {
            layout: { x: (i % 2) * 40, y: i === 2 ? 40 : 0, width: 40, height: 40 },
          },
        })
    })
    expect(item('b').props.borderTopRightRadius).toBeUndefined()
    expect(item('c').props.borderLeftWidth).toBeUndefined()
    expect(item('b').props.borderLeftWidth).toBe(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})
