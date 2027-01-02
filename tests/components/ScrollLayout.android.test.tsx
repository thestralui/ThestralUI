import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Text } from 'react-native'
import { ReorderableList } from 'thestralui/reorderable-list'
import { ScrollView } from '@thestralui/ui/components/layout/scroll-view/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return { ...native, Platform: { ...native.Platform, OS: 'android' } }
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('a form can prevent edge stretch from intercepting the next tap without changing other scroll views', async () => {
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <ScrollView testID="form" bounces={false} />
          <ScrollView testID="rail" horizontal bounces={false} overScrollMode="always" />
          <ScrollView testID="list" bounces={false} overScrollMode="auto" />
          <ScrollView testID="feed" />
          <ScrollView testID="menu" bounces />
        </ThestralUIProvider>
      )
    })
    const mode = (id: string) =>
      tree.root.find((node) => typeof node.type === 'string' && node.props.testID === id)
        .props.overScrollMode
    expect(mode('form')).toBe('never')
    expect(mode('rail')).toBe('always')
    expect(mode('list')).toBe('auto')
    expect(mode('feed')).toBeUndefined()
    expect(mode('menu')).toBeUndefined()
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('a long Android reorder list scrolls without a tiny indicator beside its page controls', async () => {
  const items = Array.from({ length: 2000 }, (_, index) => String(index))
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <ReorderableList
            testID="queue"
            label="Queue"
            direction="rtl"
            native
            items={items}
            getKey={(item) => item}
            getLabel={(item) => item}
            renderItem={(item) => <Text>{item}</Text>}
          />
        </ThestralUIProvider>
      )
    })
    const scroll = tree.root.findByType('ScrollView' as never)
    expect(scroll.props.showsVerticalScrollIndicator).toBe(false)
    expect(scroll.props.scrollEnabled).not.toBe(false)
    const rows = () => tree.root.findAllByProps({ testID: 'queue-row-50' })
    expect(rows()).toHaveLength(0)
    await act(async () => {
      scroll.props.onScroll({ nativeEvent: { contentOffset: { x: 0, y: 3000 } } })
    })
    expect(rows().length).toBeGreaterThan(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})
