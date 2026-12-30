import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  ThestralUIProvider,
  View,
  type OnTransition,
} from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { useLayoutEffect, useRef } from 'react'
import { expect, test, vi } from 'vitest'

const defaults = getDefaultThestralUIConfig('native')

test('opening retains fractional native layout through the last frame', async () => {
  const config = createThestralUI({
    ...defaults,
    animations: { ...defaults.animations, isStub: false, useAnimations: () => null },
  })
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Accordion type="single" value={open ? 'one' : ''}>
        <Accordion.Item value="one">
          <Accordion.HeightAnimator testID="panel" transition="5000ms">
            <Accordion.Content>
              <View />
            </Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const natural = 97 + 1 / 3
  const layout = (height: number) => ({ nativeEvent: { layout: { height, width: 224 } } })
  let tree!: ReactTestRenderer
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    await act(async () => {
      tree = create(scene(false), {
        createNodeMock: (element) => {
          const { testID } = element.props as { testID?: string }
          const height = testID === 'panel' ? 0 : natural
          return {
            offsetHeight: Math.round(height),
            getBoundingClientRect: () => ({ height }),
          }
        },
      })
    })
    await act(async () => tree.update(scene(true)))
    const panel = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'panel'
    )
    const measure = panel.find(
      (node) => node !== panel && typeof node.type === 'string' && !!node.props.onLayout
    )
    const style = () => Object.assign({}, ...[panel.props.style].flat(Infinity))
    await act(async () => measure.props.onLayout(layout(natural)))
    expect(style().minHeight).toBe(natural)
    await act(async () => {
      panel.props.onLayout(layout(natural - 2 / 3))
      vi.advanceTimersByTime(100)
    })
    expect(style().height).toBe(0)
    await act(async () => {
      panel.props.onLayout(layout(natural))
      vi.advanceTimersByTime(100)
    })
    expect(style().height).toBe('auto')
  } finally {
    await act(async () => tree?.unmount())
    vi.useRealTimers()
  }
})

test.each([
  { transition: undefined, isStub: true },
  { transition: '200ms', isStub: true },
  { transition: 'opacity 200ms', isStub: false },
])(
  'a native panel without a running height transition releases its body and remeasures an empty reopen ($transition, stub $isStub)',
  async ({ transition, isStub }) => {
    const config = createThestralUI({
      ...defaults,
      animations: { ...defaults.animations, isStub, useAnimations: () => null },
    })
    const scene = (open: boolean) => (
      <ThestralUIProvider config={config}>
        <Accordion type="single" value={open ? 'one' : ''}>
          <Accordion.Item value="one">
            <Accordion.HeightAnimator testID="panel" transition={transition} padding={4}>
              <Accordion.Content>
                <View testID="editor" />
              </Accordion.Content>
            </Accordion.HeightAnimator>
          </Accordion.Item>
        </Accordion>
      </ThestralUIProvider>
    )
    let height = 72
    const createNodeMock = () => ({
      getBoundingClientRect: () => ({ height }),
      get offsetHeight() {
        return height
      },
    })
    let tree!: ReactTestRenderer
    const panel = () =>
      tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'panel'
      )
    const style = () => Object.assign({}, ...[panel().props.style].flat(Infinity))
    try {
      await act(async () => {
        tree = create(scene(false), { createNodeMock })
      })
      await act(async () => tree.update(scene(true)))
      expect(style().minHeight).toBe(72)
      await act(async () =>
        panel().props.onLayout({ nativeEvent: { layout: { height, width: 300 } } })
      )
      await act(async () => tree.update(scene(false)))
      expect(tree.root.findAllByProps({ testID: 'editor' })).toHaveLength(0)
      expect(style().display).toBe('none')
      height = 0
      await act(async () => tree.update(scene(true)))
      expect(style().minHeight).toBe(0)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)

test('a replacement native close keeps its body until the last transition ends', async () => {
  let notify: OnTransition | undefined
  const config = createThestralUI({
    ...defaults,
    animations: {
      ...defaults.animations,
      isStub: false,
      useAnimations({
        onTransition,
        style,
      }: {
        onTransition?: OnTransition
        style: Record<string, unknown>
      }) {
        const previous = useRef(style.minHeight)
        useLayoutEffect(() => {
          const closing = previous.current !== 0 && style.minHeight === 0
          previous.current = style.minHeight
          if (closing && onTransition) {
            notify = onTransition
            notify({ phase: 'start', cause: 'update' })
          }
        }, [onTransition, style.minHeight])
        return null
      },
    },
  })
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Accordion type="single" value={open ? 'one' : ''}>
        <Accordion.Item value="one">
          <Accordion.HeightAnimator testID="panel" transition="200ms" padding={6}>
            <Accordion.Content>
              <View testID="editor" />
            </Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  const bodies = () => tree.root.findAllByProps({ testID: 'editor' }).length
  try {
    await act(async () => {
      tree = create(scene(false), {
        createNodeMock: () => ({
          offsetHeight: 60,
          getBoundingClientRect: () => ({ height: 60 }),
        }),
      })
    })
    await act(async () => tree.update(scene(true)))
    const panel = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'panel'
    )
    await act(async () =>
      panel.props.onLayout({ nativeEvent: { layout: { height: 60, width: 240 } } })
    )
    notify = undefined
    await act(async () => tree.update(scene(false)))
    expect(bodies()).toBeGreaterThan(0)
    const transition = notify as OnTransition | undefined
    expect(transition).toBeTypeOf('function')
    await act(async () => {
      transition!({ phase: 'end', cause: 'update', finished: false })
      transition!({ phase: 'start', cause: 'update' })
    })
    expect(bodies()).toBeGreaterThan(0)
    await act(async () => transition!({ phase: 'end', cause: 'update', finished: false }))
    expect(bodies()).toBe(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('an empty reopen replaces a previously measured native height with zero', async () => {
  const config = createThestralUI(defaults)
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Accordion type="single" value={open ? 'one' : ''}>
        <Accordion.Item value="one">
          <Accordion.HeightAnimator testID="measured">
            <Accordion.Content>
              <View />
            </Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  let height = 72
  const createNodeMock = () => ({ getBoundingClientRect: () => ({ height }) })
  let tree!: ReactTestRenderer
  const minimum = () => {
    const panel = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'measured'
    )
    return Object.assign({}, ...[panel.props.style].flat(Infinity)).minHeight
  }
  try {
    await act(async () => {
      tree = create(scene(false), { createNodeMock })
    })
    await act(async () => tree.update(scene(true)))
    expect(minimum()).toBe(72)
    // Close before the outer layout event so the next open depends on
    // the synchronous inner measurement alone.
    await act(async () => tree.update(scene(false)))
    height = 0
    await act(async () => tree.update(scene(true)))
    expect(minimum()).toBe(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})
