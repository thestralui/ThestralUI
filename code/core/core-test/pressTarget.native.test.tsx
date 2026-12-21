import { defaultConfig } from '@thestralui/config/v6'
import {
  createThestralUI,
  isAndroid,
  setupHooks,
  ThestralUIProvider,
  View,
} from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { NativeMenuContext } from '@thestralui/native'
import type { ComponentProps } from 'react'
import { PixelRatio, Pressable, Text, TextInput, type ViewProps } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, expectTypeOf, test, vi } from 'vitest'
import { getBaseViews } from '../core/src/getBaseViews.native'
import { applyNativePressTarget } from '../web/src/helpers/pressTarget'

setupHooks({ getBaseViews })
const config = createThestralUI(defaultConfig)

test('registers Android hardware clicks on enabled actions and delivers each activation once', async () => {
  const legacyNativeProps = { focusable: false } satisfies Pick<ViewProps, 'focusable'>
  expectTypeOf<
    'focusable' extends keyof ComponentProps<typeof View> ? true : false
  >().toEqualTypeOf<false>()
  const onPress = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View testID="action" onPress={onPress} />
        <View testID="opt-out" tabIndex={-1} onPress={onPress} />
        <View testID="native-opt-out" {...legacyNativeProps} onPress={onPress} />
        <View testID="disabled" disabled onPress={onPress} />
        <View testID="hidden" accessible={false} onPress={onPress} />
        <View testID="observer" onPressIn={onPress} />
        <View testID="styled" backgroundColor="white press:red" />
        <NativeMenuContext.Provider value>
          <View testID="menu-owned" onPress={onPress} />
        </NativeMenuContext.Provider>
      </ThestralUIProvider>
    )
  })
  try {
    const host = (id: string) =>
      tree.root.find((node) => typeof node.type === 'string' && node.props.testID === id)
        .props
    const action = host('action')
    expect(action.tabIndex).toBe(isAndroid ? 0 : undefined)
    expect(host('opt-out').tabIndex).toBe(-1)
    for (const id of [
      'native-opt-out',
      'disabled',
      'hidden',
      'observer',
      'styled',
      'menu-owned',
    ]) {
      expect(host(id).tabIndex).toBeUndefined()
    }
    const click = { nativeEvent: {}, target: 1, currentTarget: 1 }
    await act(async () => {
      action.onClick(click)
      action.onClick({ ...click, nativeEvent: { pointerType: 'touch' } })
      action.onClick({ ...click, target: 2, stopPropagation() {} })
    })
    expect(onPress).toHaveBeenCalledExactlyOnceWith(click)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('shows Android input focus on just the owning action and clears it on blur', async () => {
  const onFocus = vi.fn()
  const onPress = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View
          testID="action"
          onFocus={onFocus}
          onPress={onPress}
          outlineWidth={{ 'focus-visible': 2 }}
          outlineStyle={{ 'focus-visible': 'solid' }}
          outlineOffset={{ 'focus-visible': -2 }}
        />
      </ThestralUIProvider>
    )
  })
  try {
    const host = () =>
      tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'action'
      ).props
    const style = () => Object.assign({}, ...[host().style].flat(Infinity))
    const focus = { currentTarget: 1, target: 1 }
    await act(async () => {
      host().onResponderGrant(pressEvent())
      host().onResponderRelease(pressEvent())
    })
    expect(style().outlineWidth).toBeUndefined()
    expect(onPress).toHaveBeenCalledTimes(1)
    const child = { ...focus, target: 2 }
    await act(async () => host().onFocus(child))
    expect(onFocus).toHaveBeenCalledWith(child)
    expect(style().outlineWidth).toBeUndefined()
    await act(async () => host().onBlur(child))
    await act(async () => host().onFocus(focus))
    expect(onFocus).toHaveBeenCalledWith(focus)
    if (isAndroid) {
      expect(style()).toMatchObject({
        outlineWidth: 2,
        outlineStyle: 'solid',
        outlineOffset: -2,
      })
    } else {
      expect(style().outlineWidth).toBeUndefined()
    }
    await act(async () => host().onBlur(focus))
    expect(style().outlineWidth).toBeUndefined()
    expect(onPress).toHaveBeenCalledTimes(1)
  } finally {
    await act(async () => tree.unmount())
  }
})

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
        <View
          testID="menu-check"
          role="menuitemcheckbox"
          aria-checked
          onPress={onPress}
        />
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
  expect(host('menu-check').role).toBe('checkbox')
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
    const x = isAndroid ? 16 : 14
    const y = isAndroid ? 13 : 11
    expect(pixels(insets.left)).toBe(Math.ceil(x * density))
    expect(pixels(insets.right)).toBe(Math.ceil(x * density))
    expect(pixels(insets.top)).toBe(Math.ceil(y * density))
    expect(pixels(insets.bottom)).toBe(Math.ceil(y * density))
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
      expect(pixels(hitSlop.left)).toBe(42)
      expect(pixels(hitSlop.top)).toBe(35)
    } else {
      expect(hitSlop.left).toBe(14)
      expect(hitSlop.top).toBe(11)
    }
  } finally {
    pixelRatio.mockRestore()
    if (tree) await act(async () => tree.unmount())
  }
})

test.each([undefined, 0])(
  'keeps automatic vertical hit insets at zero for a row with height %s',
  (height) => {
    const props: Parameters<typeof applyNativePressTarget>[0] = {}
    applyNativePressTarget(props, { width: 16, height }, { startedUnhydrated: false }, 1)
    const horizontal = isAndroid ? 16 : 14
    expect(props.hitSlop).toEqual({
      left: horizontal,
      right: horizontal,
      top: 0,
      bottom: 0,
    })
  }
)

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
  const y = isAndroid ? 4 : 2
  expect(target.props.hitSlop).toEqual({
    left: 16,
    right: isAndroid ? 12 : 10,
    top: y,
    bottom: y,
  })
  await layout(64, 60)
  expect(target.props.hitSlop).toEqual({ left: 16, right: 1, top: 2, bottom: 0 })
  await layout(16, 16)
  const small = isAndroid ? 16 : 14
  expect(target.props.hitSlop).toEqual({
    left: 16,
    right: small,
    top: small,
    bottom: small,
  })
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
  const y = isAndroid ? 14 : 12
  expect(target.props.hitSlop).toEqual({ left: 18, right: 21, top: y, bottom: y })
  await act(async () => tree.unmount())
})
