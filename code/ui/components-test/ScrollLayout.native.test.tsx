import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { ScrollView } from '@thestralui/scroll-view'
import { Profiler } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('a named scrollport preserves control order and delivers scroll events without React commits', async () => {
  const onScroll = vi.fn()
  const commits = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Profiler id="feed" onRender={commits}>
            <ScrollView
              testID="feed"
              accessibilityLabel="Stores"
              onScroll={onScroll}
              scrollEventThrottle={16}
            >
              <View role="button" accessibilityLabel="Store hours" onPress={() => {}} />
              <View role="button" accessibilityLabel="Save store" onPress={() => {}} />
            </ScrollView>
          </Profiler>
        </ThestralUIProvider>
      )
    })
    const scroll = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'feed'
    )
    expect(scroll.props.accessibilityLabel).toBe('Stores')
    expect(scroll.props.accessible).not.toBe(true)
    const controls = scroll.findAll(
      (node) => typeof node.type === 'string' && node.props.accessible === true
    )
    expect(controls.map((node) => node.props.accessibilityLabel)).toEqual([
      'Store hours',
      'Save store',
    ])
    commits.mockClear()
    for (let y = 1; y <= 60; y++) {
      await act(async () =>
        scroll.props.onScroll({ nativeEvent: { contentOffset: { x: 0, y } } })
      )
    }
    expect(onScroll).toHaveBeenCalledTimes(60)
    expect(commits).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree?.unmount())
  }
})
