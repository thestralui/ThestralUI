import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  getMedia,
  setMediaState,
  style,
  ThestralUIProvider,
  updateMediaListeners,
  View,
} from 'thestralui/styling'
import { ScrollView } from '@thestralui/ui/components/layout/scroll-view/index'
import { Profiler } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('scroll content follows a breakpoint change without a parent render', async () => {
  const previous = getMedia()
  const content = style({ opacity: '1 sm:0.5' })
  let tree!: TestRenderer.ReactTestRenderer
  const opacity = () =>
    tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'feed'
    ).props.contentContainerStyle.opacity
  try {
    setMediaState({ ...previous, sm: false })
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <ScrollView testID="feed" contentContainerStyle={content} />
        </ThestralUIProvider>
      )
    })
    expect(opacity()).toBe(1)
    await act(async () => {
      setMediaState({ ...previous, sm: true })
      updateMediaListeners()
    })
    expect(opacity()).toBe(0.5)
  } finally {
    await act(async () => tree?.unmount())
    setMediaState(previous)
    updateMediaListeners()
  }
})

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
