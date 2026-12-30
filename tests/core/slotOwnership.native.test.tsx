import { mergeSlotStyleProps } from '@thestralui/ui/styling/mergeSlotStyleProps'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  Slot,
  Slottable,
  style,
  Theme,
  ThestralUIProvider,
  View,
} from 'thestralui/styling'
import { type ReactNode, useState } from 'react'
import { Pressable, View as Host } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
const screen = (child: ReactNode) => (
  <ThestralUIProvider config={config}>{child}</ThestralUIProvider>
)
async function mount(child: ReactNode) {
  await act(async () => {
    tree = create(screen(child), { createNodeMock: () => ({}) })
  })
  return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === 'action')
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
const piece = style({ height: 24 })
test('slot keeps independent accessibility state and range fields', () => {
  const merged = mergeSlotStyleProps(
    { accessibilityState: { busy: true }, accessibilityValue: { max: 10, min: 0 } },
    { accessibilityState: { checked: true }, accessibilityValue: { now: 6 } }
  )
  expect(merged.accessibilityState).toEqual({ busy: true, checked: true })
  expect(merged.accessibilityValue).toEqual({ max: 10, min: 0, now: 6 })
})
test('a concrete native role overrides an inherited role alias', () => {
  const merged = mergeSlotStyleProps({ role: 'button' }, { accessibilityRole: 'link' })
  expect(merged.role ?? merged.accessibilityRole).toBe('link')
})
test('a slotted style piece retains the other style layer', async () => {
  const target = await mount(
    <Slot style={{ width: 30 }}>
      <View testID="action" style={piece} />
    </Slot>
  )
  expect(Object.assign({}, ...[target.props.style].flat(Infinity))).toMatchObject({
    width: 30,
    height: 24,
  })
})
test('a pressable callback still receives each state', () => {
  const merged = mergeSlotStyleProps(
    { style: { width: 42 } },
    { style: ({ pressed }: { pressed: boolean }) => ({ opacity: pressed ? 0.5 : 1 }) }
  )
  expect(
    Object.assign({}, ...[merged.style({ pressed: true })].flat(Infinity))
  ).toMatchObject({ width: 42, opacity: 0.5 })
})
test('a child can opt out of slop at an exact cell boundary', () => {
  const merged = mergeSlotStyleProps(
    { hitSlop: { top: 6 } },
    { hitSlop: 0, pressRetentionOffset: 0 }
  )
  expect(merged.hitSlop).toBe(0)
})
test('data callbacks preserve every argument even for objects carrying a defaultPrevented field', () => {
  const owner = vi.fn(),
    child = vi.fn()
  const merged = mergeSlotStyleProps({ onValueChange: owner }, { onValueChange: child })
  const value = { defaultPrevented: true }
  merged.onValueChange(value, 12)
  expect.soft(child).toHaveBeenCalledWith(value, 12)
  expect(owner).toHaveBeenCalledWith(value, 12)
})
test('a responder owner may claim the contact or veto termination', () => {
  const merged = mergeSlotStyleProps(
    { onStartShouldSetResponder: () => true, onResponderTerminationRequest: () => false },
    { onStartShouldSetResponder: () => false, onResponderTerminationRequest: () => true }
  )
  expect(merged.onStartShouldSetResponder({})).toBe(true)
  expect(merged.onResponderTerminationRequest({})).toBe(false)
  const reverse = mergeSlotStyleProps(
    { onStartShouldSetResponder: () => false, onResponderTerminationRequest: () => true },
    { onStartShouldSetResponder: () => true, onResponderTerminationRequest: () => false }
  )
  expect(reverse.onStartShouldSetResponder({})).toBe(true)
  expect(reverse.onResponderTerminationRequest({})).toBe(false)
})
test('stable refs stay attached across a recreated child', async () => {
  const owner = vi.fn(),
    child = vi.fn()
  const action = () => (
    <Slot ref={owner}>
      <Host testID="action" ref={child} />
    </Slot>
  )
  await mount(action())
  await act(async () => tree!.update(screen(action())))
  expect(owner).toHaveBeenCalledOnce()
  expect(child).toHaveBeenCalledOnce()
})
test.each(['marker', 'fragment', 'theme', 'array'] as const)(
  'delegates owner actions past a sole %s child',
  async (kind) => {
    const press = vi.fn()
    const child = <Pressable testID="action" key="one" />
    const target = await mount(
      <Slot onPress={press}>
        {kind === 'marker' ? (
          <Slottable>{child}</Slottable>
        ) : kind === 'fragment' ? (
          <>{child}</>
        ) : kind === 'theme' ? (
          <Theme name="light">{child}</Theme>
        ) : (
          [child]
        )}
      </Slot>
    )
    target.props.onPress?.({})
    expect(press).toHaveBeenCalledOnce()
  }
)
test.each([
  'onPressIn',
  'onPressOut',
  'onFocus',
  'onBlur',
  'onHoverIn',
  'onHoverOut',
] as const)('slotted hosts retain %s', async (name) => {
  const callback = vi.fn()
  const target = await mount(
    <View asChild {...{ [name]: callback }}>
      <Pressable testID="action" />
    </View>
  )
  target.props[name]?.({})
  expect(callback).toHaveBeenCalledOnce()
})
test('passThrough leaves the same slotted editor mounted', async () => {
  let mounts = 0
  function Editor() {
    useState(() => ++mounts)
    return <Host testID="action" />
  }
  const action = (passThrough: boolean) => (
    <View asChild passThrough={passThrough}>
      <Editor />
    </View>
  )
  await mount(action(false))
  await act(async () => tree!.update(screen(action(true))))
  expect(mounts).toBe(1)
})
test.each(['caption', 0])('a primitive %s gets a text target', async (value) => {
  const target = await mount(<Slot testID="action">{value}</Slot>)
  expect(String(target.props.children)).toBe(String(value))
})
test('a slotted press clause changes while a contact is held', async () => {
  const target = await mount(
    <View asChild opacity="1 press:0.4">
      <Pressable testID="action" />
    </View>
  )
  await act(async () => target.props.onPressIn?.({}))
  expect(Object.assign({}, ...[target.props.style].flat(Infinity)).opacity).toBe(0.4)
  await act(async () => target.props.onPressOut?.({}))
  expect(Object.assign({}, ...[target.props.style].flat(Infinity)).opacity).toBe(1)
})
