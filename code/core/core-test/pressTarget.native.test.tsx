import { defaultConfig } from '@thestralui/config/v6'
import {
  createThestralUI,
  isAndroid,
  setupHooks,
  ThestralUIProvider,
  View,
} from '@thestralui/core'
import { PixelRatio, Pressable, Text, TextInput } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { getBaseViews } from '../core/src/getBaseViews.native'
import { applyNativePressTarget } from '../web/src/helpers/pressTarget'

setupHooks({ getBaseViews })
const config = createThestralUI(defaultConfig)

test('gives actionable hosts a button role while preserving native control semantics', async () => {
  const Caption = () => <Text>Finish review</Text>
  const onPress = () => {}
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View testID="caption" onPress={onPress}>
          <Caption />
        </View>
        <View testID="long" onLongPress={onPress} />
        <View testID="observer" onPressIn={onPress} />
        <View testID="hidden" accessible={false} onPress={onPress} />
        <View testID="explicit" role="none" onPress={onPress} />
        <View asChild onPress={onPress}>
          <Pressable testID="slot-action" />
        </View>
        <View asChild onPress={onPress}>
          <Pressable testID="slot-link" accessibilityRole="link" />
        </View>
        <View asChild onPress={onPress}>
          <Pressable testID="slot-role" role="radio" />
        </View>
        <View asChild onPress={onPress}>
          <Pressable testID="slot-hidden" accessible={false} />
        </View>
        <View asChild onPress={onPress}>
          <TextInput testID="slot-input" />
        </View>
      </ThestralUIProvider>
    )
  })
  const host = (id: string) =>
    tree.root.find((node) => typeof node.type === 'string' && node.props.testID === id)
      .props

  expect(host('caption')).toMatchObject({ accessible: true, accessibilityRole: 'button' })
  expect(host('caption').accessibilityLabel).toBeUndefined()
  expect(host('long').accessibilityRole).toBe('button')
  expect(host('slot-action').accessibilityRole).toBe('button')
  expect(host('slot-link').accessibilityRole).toBe('link')
  expect(host('explicit').role).toBe('none')
  expect(host('slot-role').role).toBe('radio')
  for (const id of [
    'observer',
    'hidden',
    'explicit',
    'slot-role',
    'slot-hidden',
    'slot-input',
  ])
    expect(host(id).accessibilityRole, id).toBeUndefined()
  await act(async () => tree.unmount())
})

test('rounds Android touch insets outward to complete physical pixels', async () => {
  for (const density of [1, 2, 2.625, 3.125]) {
    const props: Parameters<typeof applyNativePressTarget>[0] = {}
    applyNativePressTarget(
      props,
      { width: 16, height: 22 },
      { startedUnhydrated: false },
      density
    )
    const insets = props.hitSlop
    if (!insets || typeof insets === 'number') throw Error('Expected edge insets')

    const pixels = (value = 0) => Math.trunc(Math.fround(Math.fround(value) * density))
    expect(pixels(insets.left)).toBe(Math.ceil(14 * density))
    expect(pixels(insets.right)).toBe(Math.ceil(14 * density))
    expect(pixels(insets.top)).toBe(Math.ceil(11 * density))
    expect(pixels(insets.bottom)).toBe(Math.ceil(11 * density))
  }

  const density = 2.625
  const pixelRatio = vi.spyOn(PixelRatio, 'get').mockReturnValue(density)
  let tree!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <View testID="pixel-target" width={16} height={22} onPress={() => {}} />
        </ThestralUIProvider>
      )
    })
    const { hitSlop } = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'pixel-target'
    ).props
    if (isAndroid) {
      const pixels = (value: number) =>
        Math.trunc(Math.fround(Math.fround(value) * density))
      expect(pixels(hitSlop.left)).toBe(37)
      expect(pixels(hitSlop.top)).toBe(29)
    } else {
      expect(hitSlop.left).toBe(14)
      expect(hitSlop.top).toBe(11)
    }
  } finally {
    pixelRatio.mockRestore()
    if (tree) await act(async () => tree.unmount())
  }
})

test('recomputes each hit inset after layout and retains larger caller insets', async () => {
  const onLayout = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View
          testID="target"
          onPress={() => {}}
          onLayout={onLayout}
          hitSlop={{ left: 16, right: 1, top: 2 }}
        />
      </ThestralUIProvider>
    )
  })
  const target = tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'target'
  )
  const layout = (width: number, height: number) =>
    act(async () => target.props.onLayout({ nativeEvent: { layout: { width, height } } }))

  await layout(24, 40)
  expect(target.props.hitSlop).toEqual({ left: 16, right: 10, top: 2, bottom: 2 })
  await layout(64, 60)
  expect(target.props.hitSlop).toEqual({ left: 16, right: 1, top: 2, bottom: 0 })
  await layout(16, 16)
  expect(target.props.hitSlop).toEqual({ left: 16, right: 14, top: 14, bottom: 14 })
  expect(onLayout).toHaveBeenCalledTimes(3)
  await act(async () => tree.unmount())
})

test('a slotted native pressable keeps its larger edge and the measured minimum', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View asChild onPress={() => {}} hitSlop={{ left: 18 }}>
          <Pressable testID="slotted" hitSlop={{ right: 21, top: 1 }} />
        </View>
      </ThestralUIProvider>
    )
  })
  const target = tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'slotted'
  )
  await act(async () =>
    target.props.onLayout({ nativeEvent: { layout: { width: 16, height: 20 } } })
  )
  expect(target.props.hitSlop).toEqual({ left: 18, right: 21, top: 12, bottom: 12 })
  await act(async () => tree.unmount())
})
