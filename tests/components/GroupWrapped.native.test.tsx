import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Suspense } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect } from 'vitest'
import { XGroup, YGroup } from '@thestralui/ui/components/layout/group/index'
import { ListItem } from 'thestralui'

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

test('ListItem.Apply gives each nested Group.Item a distinct joined edge', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <YGroup>
            <ListItem.Apply color="red">
              <YGroup.Item>
                <ListItem testID="first" title="First" />
              </YGroup.Item>
              <YGroup.Item>
                <ListItem testID="last" title="Last" />
              </YGroup.Item>
            </ListItem.Apply>
          </YGroup>
        </ThestralUIProvider>
      )
    })
    const item = (id: string) => tree.root.find((node) => node.props.testID === id)
    expect(item('first').props.borderBottomLeftRadius).toBe(0)
    expect(item('first').props.borderTopWidth).toBeUndefined()
    expect(item('last').props.borderTopWidth).toBe(0)
    expect(item('last').props.borderBottomLeftRadius).toBeUndefined()
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('a group accepts a Suspense boundary alongside joined items', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <YGroup>
            <Suspense fallback={null}>
              <View testID="caption" />
            </Suspense>
            <YGroup.Item>
              <View testID="single" />
            </YGroup.Item>
          </YGroup>
        </ThestralUIProvider>
      )
    })
    expect(tree.root.findByProps({ testID: 'caption' })).toBeDefined()
    expect(
      tree.root.findByProps({ testID: 'single' }).props.borderTopWidth
    ).toBeUndefined()
  } finally {
    await act(async () => tree?.unmount())
  }
})
