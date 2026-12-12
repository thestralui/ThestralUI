import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { createRef, type ComponentRef } from 'react'
import { Pressable, Text } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('the native Pressable renderer delivers release, cancellation and disabled interaction', async () => {
  vi.useFakeTimers()
  const onPress = vi.fn()
  const onPressIn = vi.fn()
  const onPressOut = vi.fn()
  const ref = createRef<ComponentRef<typeof Pressable>>()
  const nativeView = { focus: vi.fn() }
  const content = (disabled: boolean) => (
    <Pressable
      testID="share"
      ref={ref}
      disabled={disabled}
      accessibilityLabel="Share"
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
    >
      {({ pressed }) => <Text>{pressed ? 'Holding' : 'Share'}</Text>}
    </Pressable>
  )
  let tree: TestRenderer.ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = TestRenderer.create(content(false), { createNodeMock: () => nativeView })
    })
    const host = () =>
      tree!.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'share'
      )
    const touch = pressEvent()
    expect(ref.current).toBe(nativeView)
    expect(host().props.accessibilityLabel).toBe('Share')
    expect(host().props.onPress).toBe(onPress)
    expect(host().props.onStartShouldSetResponder()).toBe(true)
    await act(async () => host().props.onResponderGrant(touch))
    expect(host().props.style.opacity).toBe(0.5)
    expect(tree!.root.findByType(Text).props.children).toBe('Holding')
    await act(async () => {
      host().props.onResponderRelease(touch)
      vi.runAllTimers()
    })
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(host().props.style.opacity).toBe(1)
    await act(async () => host().props.onResponderGrant(touch))
    await act(async () => {
      host().props.onResponderTerminate(touch)
      vi.runAllTimers()
    })
    expect(onPressIn).toHaveBeenCalledTimes(2)
    expect(onPressOut).toHaveBeenCalledTimes(2)
    expect(onPress).toHaveBeenCalledTimes(1)
    await act(async () => tree!.update(content(true)))
    expect(host().props.onStartShouldSetResponder()).toBe(false)
    await act(async () => host().props.onClick(touch))
    expect(onPress).toHaveBeenCalledTimes(1)
  } finally {
    if (tree) await act(async () => tree!.unmount())
    vi.useRealTimers()
  }
})
