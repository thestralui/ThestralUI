import type { ComponentProps, ReactNode } from 'react'
import {
  PanResponder,
  Text,
  View,
  type PressResponderConfig,
} from 'thestralui/react-native-web'
import { Text as HostText, View as HostView } from '@thestralui/web'
import { expect, expectTypeOf, test } from 'vitest'

test('the compatibility subpath keeps the shared hosts and their renderable child types', () => {
  expect(View).toBe(HostView)
  expect(Text).toBe(HostText)
  expectTypeOf<ComponentProps<typeof View>['children']>().toEqualTypeOf<ReactNode>()
  expectTypeOf<ComponentProps<typeof Text>['children']>().toEqualTypeOf<ReactNode>()
  expectTypeOf<PressResponderConfig>().not.toBeAny()
  expectTypeOf<PressResponderConfig['onPress']>().not.toBeAny()
})

test('the browser PanResponder creates handlers and tracks the current interaction', () => {
  expect(PanResponder()).toBeNull()
  const responder = PanResponder.create({ onStartShouldSetPanResponder: () => true })
  expect(responder.getInteractionHandle()).toBeUndefined()
  expect(responder.panHandlers.onStartShouldSetResponder).toBeTypeOf('function')
  expect(responder.panHandlers.onResponderGrant).toBeTypeOf('function')
  expect(responder.panHandlers.onResponderRelease).toBeTypeOf('function')
})
