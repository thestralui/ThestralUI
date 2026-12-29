import type { ComponentProps, ReactNode } from 'react'
import {
  PanResponder,
  Platform,
  Text,
  View,
  type usePressEvents,
  type PressResponderConfig,
} from 'thestralui/react-native-web'
import { Text as HostText, View as HostView } from 'thestralui/styling'
import { expect, expectTypeOf, test } from 'vitest'

test('the compatibility subpath keeps the shared hosts and their renderable child types', () => {
  expect(View).toBe(HostView)
  expect(Text).toBe(HostText)
  expectTypeOf<ComponentProps<typeof View>['children']>().toEqualTypeOf<ReactNode>()
  expectTypeOf<ComponentProps<typeof Text>['children']>().toEqualTypeOf<ReactNode>()
  expectTypeOf<PressResponderConfig>().not.toBeAny()
  expectTypeOf<PressResponderConfig['onPress']>().not.toBeAny()
  type Move = Parameters<NonNullable<PressResponderConfig['onPressMove']>>[0]
  expectTypeOf<Move['currentTarget']>().toExtend<HTMLElement>()
  expectTypeOf<Move['nativeEvent']['pageX']>().toEqualTypeOf<number>()
  expectTypeOf<PressResponderConfig>().toExtend<
    NonNullable<Parameters<typeof usePressEvents>[1]>
  >()
})

test('the browser PanResponder creates handlers and tracks the current interaction', () => {
  expect(PanResponder()).toBeNull()
  const responder = PanResponder.create({ onStartShouldSetPanResponder: () => true })
  expect(responder.getInteractionHandle()).toBeUndefined()
  expect(responder.panHandlers.onStartShouldSetResponder).toBeTypeOf('function')
  expect(responder.panHandlers.onResponderGrant).toBeTypeOf('function')
  expect(responder.panHandlers.onResponderRelease).toBeTypeOf('function')
})

test('Platform.select returns only a present web value', () => {
  function select(value: { web: string } | { ios: number }) {
    return Platform.select(value)
  }
  const keyed: Record<string, number> = { ios: 1 }
  expectTypeOf(select).returns.toEqualTypeOf<string | undefined>()
  expectTypeOf(Platform.select(keyed)).toEqualTypeOf<number | undefined>()
  expectTypeOf(Platform.select({ web: 1 })).toEqualTypeOf<number>()
  expect(select({ web: 'web' })).toBe('web')
  expect(select({ ios: 1 })).toBeUndefined()
  expect(Platform.select(keyed)).toBeUndefined()
})
