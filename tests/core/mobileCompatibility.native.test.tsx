import { pressEvent } from '@thestralui/test-native/pressEvent'
import { usePressEvents } from '@thestralui/web/input/pressable-hook/index'
import * as Compat from 'thestralui/react-native-web'
import { useRef } from 'react'
import * as RN from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import type * as Mobile from '../../packages/thestralui/types/setup/react-native-web/index.native'

vi.mock('react-native', async (original) => ({
  ...(await original<typeof import('react-native')>()),
  Keyboard: { dismiss: vi.fn() },
  Linking: { openURL: vi.fn() },
  PanResponder: { create: vi.fn() },
}))

test('the OS supplies animation, keyboard, links, gestures and styles', () => {
  const mobile = Compat as unknown as typeof Mobile
  for (const key of ['Animated', 'Keyboard', 'Linking', 'StyleSheet'] as const)
    expect(mobile[key]).toBe(RN[key])
  const options = {}
  mobile.PanResponder.create(options)
  expect(RN.PanResponder.create).toHaveBeenCalledWith(options)
})

test.each(['press', 'responder'])(
  'mobile %s handles a contact without a click or document',
  async (mode) => {
    const callback = vi.fn()
    const change = vi.fn()
    function Child() {
      const ref = useRef(null)
      const mobile = Compat as unknown as typeof Mobile
      const press = mobile.usePressEvents(ref, {
        onPress: callback,
        onPressChange: change,
      })
      const responder = mobile.useResponderEvents(ref, {
        onStartShouldSetResponder: () => true,
        onResponderRelease: callback,
      })
      return <RN.View {...(mode === 'press' ? press : responder)} />
    }
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(<Child />)
    })
    try {
      const props = tree.root.findByType(RN.View).props
      expect(props.onStartShouldSetResponder(pressEvent())).toBe(true)
      await act(async () => props.onResponderGrant?.(pressEvent()))
      await act(async () => props.onResponderRelease(pressEvent()))
      expect(callback).toHaveBeenCalledTimes(1)
      if (mode === 'press') expect(change).toHaveBeenCalledWith(true)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each(['standalone', 'platform'])(
  'disabling a %s press ends the contact and cancels its hold',
  async (mode) => {
    vi.useFakeTimers()
    const hold = vi.fn()
    const tap = vi.fn()
    const move = vi.fn()
    const change = vi.fn()
    const usePress =
      mode === 'standalone'
        ? usePressEvents
        : (Compat as unknown as typeof Mobile).usePressEvents
    function Child({ disabled = false }) {
      const handlers = usePress(null, {
        disabled,
        delayPressStart: 0,
        delayLongPress: 100,
        onPress: tap,
        onPressMove: move,
        onLongPress: hold,
        onPressChange: change,
      })
      return <RN.View {...handlers} />
    }
    let tree!: ReactTestRenderer
    try {
      await act(async () => {
        tree = create(<Child />)
      })
      const host = () => tree.root.findByType(RN.View).props
      act(() => {
        host().onResponderGrant(pressEvent())
      })
      act(() => tree.update(<Child disabled />))
      act(() => tree.update(<Child />))
      act(() => {
        vi.advanceTimersByTime(200)
        host().onResponderMove(pressEvent(12, 10))
        host().onResponderRelease(pressEvent())
      })
      expect(hold).not.toHaveBeenCalled()
      expect(tap).not.toHaveBeenCalled()
      expect(move).not.toHaveBeenCalled()
      expect(change.mock.calls).toEqual([[true], [false]])
      act(() => {
        host().onResponderGrant(pressEvent())
        host().onResponderMove(pressEvent(12, 10))
        vi.advanceTimersByTime(200)
        host().onResponderRelease(pressEvent())
      })
      expect(hold).toHaveBeenCalledOnce()
      expect(move).toHaveBeenCalledOnce()
      act(() => tree.update(<Child disabled />))
      expect(host().onStartShouldSetResponder(pressEvent())).toBe(false)
    } finally {
      act(() => tree?.unmount())
      vi.useRealTimers()
    }
  }
)
