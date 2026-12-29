import type { ComponentProps, ReactNode } from 'react'
import type * as Mobile from '../../packages/thestralui/types/setup/react-native-web/index.native'
import type { PanResponderCallbacks, PanResponderInstance } from 'react-native'
import { expect, expectTypeOf, test, vi } from 'vitest'

test('the mobile entry accepts React children and typed press callbacks', () => {
  expectTypeOf<
    ComponentProps<typeof Mobile.View>['children']
  >().toEqualTypeOf<ReactNode>()
  expectTypeOf<
    ComponentProps<typeof Mobile.Text>['children']
  >().toEqualTypeOf<ReactNode>()
  expectTypeOf<Mobile.PressResponderConfig>().not.toBeAny()
  expectTypeOf<NonNullable<Mobile.PressResponderConfig['onPressChange']>>().toEqualTypeOf<
    (active: boolean) => void
  >()
  expectTypeOf<typeof Mobile.PanResponder>().toBeCallableWith()
  expectTypeOf<
    typeof Mobile.PanResponder.create
  >().returns.toEqualTypeOf<PanResponderInstance>()
})

test('PanResponder preserves its callable surface and forwards creation to the platform', async () => {
  const native = await import('react-native')
  const responder = { panHandlers: {} }
  const create = vi.fn(() => responder)
  vi.doMock('react-native', () => ({ ...native, PanResponder: { create } }))
  try {
    const PanResponder = (await import('thestralui/react-native-web'))
      .PanResponder as typeof Mobile.PanResponder
    expect(PanResponder()).toBeNull()
    expect(create).not.toHaveBeenCalled()
    const options: PanResponderCallbacks = { onMoveShouldSetPanResponder: () => true }
    expect(PanResponder.create(options)).toBe(responder)
    expect(create).toHaveBeenCalledWith(options)
  } finally {
    vi.doUnmock('react-native')
  }
})
