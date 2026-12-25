import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import { NativeMenuContext, getGestureHandler } from '@thestralui/native'
import type { ComponentProps } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, describe, expect, expectTypeOf, test, vi } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig('native'))

// captures the Manual gesture's touch callbacks so the test can drive them
function createManualStub(handlers: Record<string, (...args: any[]) => void>) {
  const gesture: any = {}
  for (const method of [
    'runOnJS',
    'manualActivation',
    'hitSlop',
    'maxDuration',
    'minDuration',
  ]) {
    gesture[method] = () => gesture
  }
  for (const method of [
    'onTouchesDown',
    'onTouchesUp',
    'onTouchesCancelled',
    'onBegin',
    'onStart',
    'onEnd',
    'onFinalize',
    'onTouchesMove',
  ]) {
    gesture[method] = (fn: any) => {
      handlers[method] = fn
      return gesture
    }
  }
  return gesture
}

// gesture handler enablement freezes on first read; tests reset it
const GESTURE_ENABLED_FREEZE_KEY = '__thestralui_gesture_enabled_freeze__'

function setGestureHandler(state: Record<string, unknown>) {
  delete (globalThis as any)[GESTURE_ENABLED_FREEZE_KEY]
  getGestureHandler().set({ ScrollView: null, RootView: null, ...state } as any)
}

afterEach(() => {
  vi.useRealTimers()
  setGestureHandler({ enabled: false, GestureDetector: null, Gesture: null })
})

describe('press handlers inside an android native menu trigger (#4241)', () => {
  test.each([
    ['tap', 'testID'],
    ['hold', 'testID'],
    ['tap', 'paired nativeID'],
    ['hold', 'paired testID'],
  ] as const)(
    'a recycled menu trigger cannot inherit an earlier %s with %s',
    async (phase, identity) => {
      vi.useFakeTimers()
      const handlers: Record<string, (...args: any[]) => void> = {}
      setGestureHandler({
        enabled: true,
        GestureDetector: ({ children }: any) => children,
        Gesture: { Manual: () => createManualStub(handlers) },
      })
      const remove = vi.fn()
      const scene = (id: string, revision = 0) => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <NativeMenuContext.Provider value>
            <View
              testID={identity === 'paired nativeID' ? 'shared' : id}
              nativeID={
                identity === 'testID'
                  ? undefined
                  : identity === 'paired nativeID'
                    ? id
                    : 'shared'
              }
              background="white press:red"
              onPress={() => remove(id, revision, 'tap')}
              onLongPress={() => remove(id, revision, 'hold')}
            />
          </NativeMenuContext.Provider>
        </ThestralUIProvider>
      )
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(scene('first'))
      })
      try {
        const down = () => handlers.onTouchesDown({ numberOfTouches: 1 })
        const up = () => handlers.onTouchesUp({ numberOfTouches: 0 })
        await act(async () => down())
        await act(async () => tree.update(scene('second')))
        await act(async () => {
          if (phase === 'hold') vi.advanceTimersByTime(700)
          up()
          vi.runAllTimers()
        })
        expect(remove.mock.calls).toEqual([])
        await act(async () => down())
        await act(async () => tree.update(scene('second', 1)))
        await act(async () => up())
        expect(remove.mock.calls).toEqual([['second', 1, 'tap']])
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test.each(['tap', 'hold', 'style only'] as const)(
    'a styled trigger cannot pass an earlier %s to a newly attached action',
    async (phase) => {
      vi.useFakeTimers()
      const handlers: Record<string, (...args: any[]) => void> = {}
      setGestureHandler({
        enabled: true,
        GestureDetector: ({ children }: any) => children,
        Gesture: { Manual: () => createManualStub(handlers) },
      })
      const old = vi.fn()
      const next = vi.fn()
      const control = (action?: () => void) => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <NativeMenuContext.Provider value>
            <View background="white press:red" onPress={action} onLongPress={action} />
          </NativeMenuContext.Provider>
        </ThestralUIProvider>
      )
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(control(phase === 'style only' ? undefined : old))
      })
      try {
        const down = () => handlers.onTouchesDown({ numberOfTouches: 1 })
        const up = () => handlers.onTouchesUp({ numberOfTouches: 0 })
        await act(async () => down())
        if (phase !== 'style only') await act(async () => tree.update(control()))
        await act(async () => tree.update(control(next)))
        await act(async () => {
          if (phase === 'hold') vi.advanceTimersByTime(700)
          up()
          vi.runAllTimers()
        })
        expect(old).not.toHaveBeenCalled()
        expect(next).not.toHaveBeenCalled()
        await act(async () => down())
        await act(async () => tree.update(control(() => next())))
        await act(async () => up())
        expect(next).toHaveBeenCalledOnce()
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test.each(['disabled down', 'interrupted tap', 'interrupted hold'] as const)(
    'cannot activate a re-enabled menu action from an earlier %s',
    async (phase) => {
      vi.useFakeTimers()
      const handlers: Record<string, (...args: any[]) => void> = {}
      setGestureHandler({
        enabled: true,
        GestureDetector: ({ children }: any) => children,
        Gesture: { Manual: () => createManualStub(handlers) },
      })
      const press = vi.fn()
      const hold = vi.fn()
      const enter = vi.fn()
      const control = (disabled: boolean) => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <NativeMenuContext.Provider value>
            <View
              disabled={disabled}
              onPressIn={enter}
              onPress={press}
              onLongPress={hold}
            />
          </NativeMenuContext.Provider>
        </ThestralUIProvider>
      )
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(control(false))
      })
      try {
        const down = () => handlers.onTouchesDown({ numberOfTouches: 1 })
        const up = () => handlers.onTouchesUp({ numberOfTouches: 0 })
        if (phase !== 'disabled down') await act(async () => down())
        await act(async () => tree.update(control(true)))
        if (phase === 'disabled down') await act(async () => down())
        await act(async () => tree.update(control(false)))
        await act(async () => {
          if (phase === 'interrupted hold') vi.advanceTimersByTime(700)
          up()
          vi.runAllTimers()
        })
        expect(enter).toHaveBeenCalledTimes(phase === 'disabled down' ? 0 : 1)
        expect(press).not.toHaveBeenCalled()
        expect(hold).not.toHaveBeenCalled()
        await act(async () => {
          down()
          up()
          down()
          vi.advanceTimersByTime(700)
          up()
        })
        expect(press).toHaveBeenCalledOnce()
        expect(hold).toHaveBeenCalledOnce()
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test.each(['attach tap', 'restore tap', 'restore hold'] as const)(
    'a menu trigger cannot %s without a new contact while the other action stays active',
    async (phase) => {
      vi.useFakeTimers()
      const handlers: Record<string, (...args: any[]) => void> = {}
      setGestureHandler({
        enabled: true,
        GestureDetector: ({ children }: any) => children,
        Gesture: { Manual: () => createManualStub(handlers) },
      })
      const tap = vi.fn()
      const hold = vi.fn()
      const control = (enabled: boolean) => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <NativeMenuContext.Provider value>
            <View
              testID="record"
              onPress={enabled || phase === 'restore hold' ? tap : undefined}
              onLongPress={enabled || phase !== 'restore hold' ? hold : undefined}
            />
          </NativeMenuContext.Provider>
        </ThestralUIProvider>
      )
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(control(phase !== 'attach tap'))
      })
      try {
        const down = () => handlers.onTouchesDown({ numberOfTouches: 1 })
        const up = () => handlers.onTouchesUp({ numberOfTouches: 0 })
        await act(async () => down())
        if (phase !== 'attach tap') await act(async () => tree.update(control(false)))
        await act(async () => tree.update(control(true)))
        await act(async () => {
          if (phase === 'restore hold') vi.advanceTimersByTime(700)
          up()
        })
        expect(hold).not.toHaveBeenCalled()
        expect(tap).not.toHaveBeenCalled()
        await act(async () => {
          down()
          up()
          down()
          vi.advanceTimersByTime(700)
          up()
        })
        expect(tap).toHaveBeenCalledOnce()
        expect(hold).toHaveBeenCalledOnce()
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test.each(['move', 'release', 'new grant', 'drag', 'distant release'] as const)(
    'a native menu trigger cannot reuse the old pointer on %s',
    async (phase) => {
      vi.useFakeTimers()
      const handlers: Record<string, (...args: any[]) => void> = {}
      setGestureHandler({
        enabled: true,
        GestureDetector: ({ children }: any) => children,
        Gesture: { Manual: () => createManualStub(handlers) },
      })
      const tap = vi.fn()
      const hold = vi.fn()
      const out = vi.fn()
      const touch = (id: number, count = 1, x = 20) => ({
        numberOfTouches: count,
        changedTouches: [{ id, absoluteX: x, absoluteY: 20 }],
      })
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(
          <ThestralUIProvider config={conf} defaultTheme="light">
            <NativeMenuContext.Provider value>
              <View onPress={tap} onLongPress={hold} onPressOut={out} />
            </NativeMenuContext.Provider>
          </ThestralUIProvider>
        )
      })
      try {
        await act(async () => {
          handlers.onTouchesDown(touch(1))
          vi.advanceTimersByTime(450)
          if (phase === 'new grant') handlers.onTouchesDown(touch(3))
          if (phase === 'move') handlers.onTouchesMove(touch(3))
          if (phase === 'drag') handlers.onTouchesMove(touch(1, 1, 220))
          if (phase !== 'release' && phase !== 'distant release')
            vi.advanceTimersByTime(100)
          if (phase === 'drag') handlers.onTouchesMove(touch(1))
          handlers.onTouchesUp(
            phase === 'distant release'
              ? touch(1, 0, 220)
              : touch(phase === 'drag' ? 1 : 3, 0)
          )
          vi.runAllTimers()
        })
        expect(hold).not.toHaveBeenCalled()
        expect(tap).toHaveBeenCalledTimes(phase === 'new grant' ? 1 : 0)
        expect(out).toHaveBeenCalledTimes(phase === 'new grant' ? 2 : 1)
        await act(async () => {
          handlers.onTouchesDown(touch(3))
          handlers.onTouchesMove(touch(3, 1, 26))
          vi.advanceTimersByTime(550)
          handlers.onTouchesUp(touch(3, 0, 26))
        })
        expect(hold).toHaveBeenCalledOnce()
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test.each(['release', 'queued hold'] as const)(
    'a removed native trigger rejects a late %s',
    async (phase) => {
      vi.useFakeTimers()
      const handlers: Record<string, (...args: any[]) => void> = {}
      setGestureHandler({
        enabled: true,
        GestureDetector: ({ children }: any) => children,
        Gesture: { Manual: () => createManualStub(handlers) },
      })
      const tap = vi.fn()
      const hold = vi.fn()
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(
          <ThestralUIProvider config={conf} defaultTheme="light">
            <NativeMenuContext.Provider value>
              <View onPress={tap} onLongPress={hold} />
            </NativeMenuContext.Provider>
          </ThestralUIProvider>
        )
      })
      const down = () => handlers.onTouchesDown({ numberOfTouches: 1 })
      if (phase === 'release') await act(async () => down())
      await act(async () => tree.unmount())
      await act(async () => {
        if (phase === 'queued hold') {
          down()
          vi.advanceTimersByTime(700)
        }
        handlers.onTouchesUp({ numberOfTouches: 0 })
      })
      expect(hold).not.toHaveBeenCalled()
      expect(tap).not.toHaveBeenCalled()
    }
  )

  test('extra pointers cancel menu taps and holds until a fresh one-finger press', async () => {
    vi.useFakeTimers()
    const handlers: Record<string, (...args: any[]) => void> = {}
    setGestureHandler({
      enabled: true,
      GestureDetector: ({ children }: any) => children,
      Gesture: { Manual: () => createManualStub(handlers) },
    })
    const press = vi.fn()
    const hold = vi.fn()
    const out = vi.fn()
    let rendered!: TestRenderer.ReactTestRenderer
    await act(async () => {
      rendered = TestRenderer.create(
        <ThestralUIProvider config={conf} defaultTheme="light">
          <NativeMenuContext.Provider value>
            <View onPress={press} onLongPress={hold} onPressOut={out} />
          </NativeMenuContext.Provider>
        </ThestralUIProvider>
      )
    })
    try {
      const down = (numberOfTouches: number) =>
        handlers.onTouchesDown({ numberOfTouches })
      const up = (numberOfTouches: number) => handlers.onTouchesUp({ numberOfTouches })
      await act(async () => {
        down(1)
        down(2)
        vi.advanceTimersByTime(700)
        up(1)
        down(2)
        up(1)
        up(0)
        down(1)
        handlers.onTouchesMove({ numberOfTouches: 2 })
        vi.advanceTimersByTime(700)
        up(0)
        down(1)
        up(1)
        up(0)
      })
      expect(hold).not.toHaveBeenCalled()
      expect(press).not.toHaveBeenCalled()
      expect(out).toHaveBeenCalledTimes(3)
      await act(async () => {
        down(1)
        up(0)
        vi.runAllTimers()
      })
      expect(press).toHaveBeenCalledOnce()
      expect(hold).not.toHaveBeenCalled()
      expect(out).toHaveBeenCalledTimes(4)
    } finally {
      await act(async () => rendered.unmount())
    }
  })

  test('leave the touch to the menu adapter and fire onLongPress instead of onPress', async () => {
    type Delay = ComponentProps<typeof View>['delayLongPress']
    expectTypeOf<Delay>().toEqualTypeOf<number | undefined>()
    expectTypeOf<string>().not.toExtend<Delay>()
    expectTypeOf<boolean>().not.toExtend<Delay>()

    vi.useFakeTimers()
    const handlers: Record<string, (...args: any[]) => void> = {}
    const GestureDetector = ({ children }: any) => children
    setGestureHandler({
      enabled: true,
      GestureDetector,
      Gesture: { Manual: () => createManualStub(handlers) },
    })

    const onPress = vi.fn()
    const onLongPress = vi.fn()
    let rendered: TestRenderer.ReactTestRenderer
    await act(async () => {
      rendered = TestRenderer.create(
        <ThestralUIProvider config={conf} defaultTheme="light">
          <NativeMenuContext.Provider value>
            <View
              testID="trigger"
              onPress={onPress}
              onLongPress={onLongPress}
              delayLongPress={250}
            />
          </NativeMenuContext.Provider>
        </ThestralUIProvider>
      )
    })

    // no responder claim anywhere, so the adapter's pressable receives the touch
    const claimers = rendered!.root.findAll(
      (node) => typeof node.props.onStartShouldSetResponder === 'function'
    )
    expect(claimers).toHaveLength(0)

    await act(async () => {
      handlers.onTouchesDown()
      vi.advanceTimersByTime(249)
      expect(onLongPress).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      handlers.onTouchesUp()
    })
    expect(onLongPress).toHaveBeenCalledTimes(1)
    expect(onPress).not.toHaveBeenCalled()

    await act(async () => {
      handlers.onTouchesDown()
      vi.advanceTimersByTime(100)
      handlers.onTouchesUp()
      vi.advanceTimersByTime(600)
    })
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onLongPress).toHaveBeenCalledTimes(1)

    await act(async () => {
      handlers.onTouchesDown()
      handlers.onTouchesCancelled()
      vi.advanceTimersByTime(600)
      handlers.onTouchesDown()
      handlers.onFinalize()
      vi.advanceTimersByTime(600)
      handlers.onTouchesDown()
      rendered!.unmount()
    })
    await act(async () => {
      vi.advanceTimersByTime(600)
    })
    expect(onLongPress).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledTimes(1)
  })
})

test('menu observers preserve down and release coordinates in native press callbacks', async () => {
  const handlers: Record<string, (...args: any[]) => void> = {}
  setGestureHandler({
    enabled: true,
    GestureDetector: ({ children }: any) => children,
    Gesture: { Manual: () => createManualStub(handlers) },
  })
  const start = vi.fn(),
    press = vi.fn(),
    end = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={conf}>
        <NativeMenuContext.Provider value>
          <View onPressIn={start} onPress={press} onPressOut={end} />
        </NativeMenuContext.Provider>
      </ThestralUIProvider>
    )
  })
  try {
    const sample = (x: number) => [{ id: 3, absoluteX: x + 10, absoluteY: 50, x, y: 4 }]
    await act(async () => {
      handlers.onTouchesDown({ numberOfTouches: 1, changedTouches: sample(6) })
      handlers.onTouchesUp({ numberOfTouches: 0, changedTouches: sample(8) })
    })
    expect(start.mock.calls[0][0].nativeEvent).toMatchObject({
      pageX: 16,
      pageY: 50,
      locationX: 6,
      locationY: 4,
      identifier: 3,
    })
    for (const callback of [press, end])
      expect(callback.mock.calls[0][0].nativeEvent).toMatchObject({
        pageX: 18,
        locationX: 8,
      })
  } finally {
    await act(async () => tree.unmount())
  }
})
