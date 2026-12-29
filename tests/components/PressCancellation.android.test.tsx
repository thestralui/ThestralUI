import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import {
  unstable_claimExternalPressOwnership,
  unstable_releaseExternalPressOwnership,
} from '@thestralui/native'
import type { ReactNode } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, describe, expect, test, vi } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig('native'))

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

async function render(element: ReactNode) {
  let rendered: TestRenderer.ReactTestRenderer | null = null
  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={conf} defaultTheme="light">
        {element}
      </ThestralUIProvider>
    )
  })
  return rendered!
}

function flattenStyle(style: any): Record<string, any> {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flattenStyle))
  }
  return style || {}
}

function hostByTestID(rendered: TestRenderer.ReactTestRenderer, testID: string) {
  return rendered.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === testID
  )
}

function backgroundOf(rendered: TestRenderer.ReactTestRenderer, testID: string) {
  return flattenStyle(hostByTestID(rendered, testID).props.style).backgroundColor
}

function responderNode(rendered: TestRenderer.ReactTestRenderer) {
  return rendered.root.find(
    (node) =>
      typeof node.props.onStartShouldSetResponder === 'function' &&
      typeof node.props.onResponderGrant === 'function' &&
      typeof node.props.onResponderRelease === 'function' &&
      typeof node.props.onResponderTerminate === 'function'
  )
}

describe('Android multi-touch cancellation', () => {
  test.each(['move', 'release'] as const)(
    'drops a replacement pointer first observed at %s',
    async (phase) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const hold = vi.fn()
      const out = vi.fn()
      const tree = await render(
        <View onPress={press} onLongPress={hold} onPressOut={out} />
      )
      const host = responderNode(tree)
      const pointer = (identifier: number) => {
        const event = pressEvent()
        Object.assign(event.nativeEvent, { identifier })
        return event
      }
      const up = pointer(3)
      up.nativeEvent.touches = []
      await act(async () => {
        host.props.onResponderGrant(pointer(1))
        if (phase === 'move') {
          host.props.onResponderMove(pointer(3))
          vi.advanceTimersByTime(700)
        }
        host.props.onResponderRelease(up)
        vi.runAllTimers()
      })
      expect(press).not.toHaveBeenCalled()
      expect(hold).not.toHaveBeenCalled()
      expect(out).toHaveBeenCalledOnce()
      await act(async () => {
        host.props.onResponderGrant(pointer(3))
        host.props.onResponderRelease(up)
      })
      expect(press).toHaveBeenCalledOnce()
      expect(out).toHaveBeenCalledTimes(2)
      await act(async () => tree.unmount())
    }
  )

  test('a replacement grant cannot inherit the interrupted press timer', async () => {
    vi.useFakeTimers()
    const press = vi.fn()
    const hold = vi.fn()
    const out = vi.fn()
    const tree = await render(
      <View onPress={press} onLongPress={hold} onPressOut={out} />
    )
    const host = responderNode(tree)
    await act(async () => {
      host.props.onResponderGrant(pressEvent())
      vi.advanceTimersByTime(450)
      host.props.onResponderGrant(pressEvent())
      vi.advanceTimersByTime(100)
      host.props.onResponderRelease(pressEvent())
      vi.runAllTimers()
    })
    expect(hold).not.toHaveBeenCalled()
    expect(press).toHaveBeenCalledOnce()
    expect(out).toHaveBeenCalledTimes(2)
    await act(async () => tree.unmount())
  })

  test('a grant with two pointers never arms a press and leaves reader clicks available', async () => {
    vi.useFakeTimers()
    const press = vi.fn()
    const begin = vi.fn()
    const hold = vi.fn()
    const tree = await render(
      <View onPressIn={begin} onPress={press} onLongPress={hold} />
    )
    const host = responderNode(tree)
    const extra = pressEvent()
    extra.nativeEvent.touches.push({ pageX: 24, pageY: 30 })
    await act(async () => {
      host.props.onResponderGrant(extra)
      vi.advanceTimersByTime(700)
      host.props.onResponderRelease(pressEvent())
    })
    expect(begin).not.toHaveBeenCalled()
    expect(hold).not.toHaveBeenCalled()
    expect(press).not.toHaveBeenCalled()
    await act(async () => host.props.onClick(pressEvent()))
    expect(press).toHaveBeenCalledOnce()
    await act(async () => tree.unmount())
  })

  test.each(['onResponderStart', 'onResponderMove'] as const)(
    'an extra pointer at %s cancels the press through replacement and final release',
    async (phase) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const hold = vi.fn()
      const out = vi.fn()
      const start = vi.fn()
      const release = vi.fn()
      const tree = await render(
        <View
          testID="photos"
          background="white press:red"
          onResponderStart={start}
          onResponderRelease={release}
          onPress={press}
          onLongPress={hold}
          onPressOut={out}
        />
      )
      const responder = () => responderNode(tree).props
      const extra = pressEvent()
      extra.nativeEvent.touches.push({ pageX: 32, pageY: 19 })
      await act(async () => responder().onResponderGrant(pressEvent()))
      expect(backgroundOf(tree, 'photos')).toBe('red')
      await act(async () => {
        responder()[phase]?.(extra)
        responder().onResponderMove(pressEvent())
        responder().onResponderStart?.(extra)
        vi.advanceTimersByTime(700)
      })
      expect(hold).not.toHaveBeenCalled()
      expect(out).toHaveBeenCalledTimes(1)
      expect(backgroundOf(tree, 'photos')).not.toBe('red')
      expect(start).toHaveBeenCalledTimes(phase === 'onResponderStart' ? 2 : 1)
      await act(async () => responder().onResponderRelease(pressEvent()))
      expect(press).not.toHaveBeenCalled()
      expect(release).toHaveBeenCalledOnce()
      await act(async () => {
        responder().onResponderGrant(pressEvent())
        responder().onResponderRelease(pressEvent())
        vi.runAllTimers()
      })
      expect(press).toHaveBeenCalledOnce()
      expect(out).toHaveBeenCalledTimes(2)
      await act(async () => tree.unmount())
    }
  )
})

describe('Android delayed responder delivery', () => {
  test.each([
    ['testID', 'tap', 'alone'],
    ['testID', 'hold', 'alone'],
    ['nativeID', 'queued hold', 'alone'],
    ['testID', 'tap', 'paired'],
    ['nativeID', 'tap', 'paired'],
    ['nativeID', 'hold', 'paired'],
  ] as const)(
    'a recycled %s cannot inherit a pending %s (%s)',
    async (identity, phase, arrangement) => {
      vi.useFakeTimers()
      const remove = vi.fn()
      const control = (id: string, revision = 0) => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <View
            testID={
              identity === 'testID' ? id : arrangement === 'paired' ? 'shared' : undefined
            }
            nativeID={
              identity === 'nativeID'
                ? id
                : arrangement === 'paired'
                  ? 'shared'
                  : undefined
            }
            background="white press:red"
            onPress={() => remove(id, revision, 'tap')}
            onLongPress={() => remove(id, revision, 'hold')}
          />
        </ThestralUIProvider>
      )
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(control('first'))
      })
      try {
        const host = () => responderNode(tree).props
        const down = pressEvent()
        await act(async () => host().onResponderGrant(down))
        await act(async () => tree.update(control('second')))
        if (phase === 'queued hold') await act(async () => tree.update(control('first')))
        await act(async () => {
          if (phase === 'hold') vi.advanceTimersByTime(700)
          host().onResponderRelease(releaseAfter(down, phase === 'tap' ? 80 : 700))
          vi.runAllTimers()
        })
        expect(remove.mock.calls).toEqual([])

        await act(async () => tree.update(control('second')))
        const fresh = pressEvent()
        await act(async () => host().onResponderGrant(fresh))
        await act(async () => tree.update(control('second', 1)))
        await act(async () => host().onResponderRelease(releaseAfter(fresh, 80)))
        await act(async () => host().onClick(pressEvent()))
        expect(remove.mock.calls).toEqual([
          ['second', 1, 'tap'],
          ['second', 1, 'tap'],
        ])
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test.each(['tap', 'hold', 'style only'] as const)(
    'a styled row cannot pass an earlier %s to a newly attached action',
    async (phase) => {
      vi.useFakeTimers()
      const old = vi.fn()
      const next = vi.fn()
      const control = (action?: () => void) => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <View
            testID="styled"
            background="white press:red"
            onPress={action}
            onLongPress={action}
          />
        </ThestralUIProvider>
      )
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(control(phase === 'style only' ? undefined : old))
      })
      try {
        const down = () => responderNode(tree).props.onResponderGrant(pressEvent())
        const up = () => responderNode(tree).props.onResponderRelease(pressEvent())
        await act(async () => {
          down()
        })
        expect(backgroundOf(tree, 'styled')).toBe('red')
        if (phase !== 'style only') await act(async () => tree.update(control()))
        await act(async () => tree.update(control(next)))
        await act(async () => {
          if (phase === 'hold') vi.advanceTimersByTime(700)
          up()
          vi.runAllTimers()
        })
        expect(old).not.toHaveBeenCalled()
        expect(next).not.toHaveBeenCalled()
        expect(backgroundOf(tree, 'styled')).not.toBe('red')
        await act(async () => {
          down()
        })
        await act(async () => tree.update(control(() => next())))
        await act(async () => {
          up()
        })
        expect(next).toHaveBeenCalledOnce()
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  // MotionEvent timestamps survive a busy JS turn even when DOWN and UP
  // reach Pressability before its first timeout can run.
  const releaseAfter = (down: ReturnType<typeof pressEvent>, ms: number) => {
    const up = pressEvent()
    up.nativeEvent.timestamp = down.nativeEvent.timestamp + ms
    up.nativeEvent.touches = []
    return up
  }

  test.each([
    [undefined, 499, false],
    [undefined, 880, true],
    [750, 749, false],
    [750, 750, true],
  ] as const)(
    'respects delay %s at %i ms with no JS timer progress',
    async (delay, ms, held) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const hold = vi.fn()
      const out = vi.fn()
      const tree = await render(
        <View
          onPress={press}
          onLongPress={hold}
          delayLongPress={delay}
          onPressOut={out}
        />
      )
      const host = responderNode(tree)
      const down = pressEvent()
      const up = releaseAfter(down, ms)
      await act(async () => {
        host.props.onResponderGrant(down)
        host.props.onResponderRelease(up)
        vi.runAllTimers()
      })
      if (held) {
        expect(hold).toHaveBeenCalledExactlyOnceWith(down)
        expect(press).not.toHaveBeenCalled()
      } else {
        expect(press).toHaveBeenCalledExactlyOnceWith(up)
        expect(hold).not.toHaveBeenCalled()
      }
      expect(out).toHaveBeenCalledOnce()
      await act(async () => tree.unmount())
    }
  )

  test.each([80, 880])(
    'rejects an Android release outside the press region after %i ms without a final MOVE',
    async (ms) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const hold = vi.fn()
      const out = vi.fn()
      const tree = await render(
        <View onPress={press} onLongPress={hold} onPressOut={out} />
      )
      try {
        const host = responderNode(tree)
        const down = pressEvent()
        const up = pressEvent(200, 200)
        up.nativeEvent.touches = []
        up.nativeEvent.timestamp = down.nativeEvent.timestamp + ms
        await act(async () => {
          host.props.onResponderGrant(down)
          host.props.onResponderRelease(up)
          vi.runAllTimers()
        })
        expect(press).not.toHaveBeenCalled()
        expect(hold).not.toHaveBeenCalled()
        expect(out).toHaveBeenCalledOnce()
        await act(async () => {
          host.props.onResponderGrant(down)
          host.props.onResponderRelease(releaseAfter(down, 80))
        })
        expect(press).toHaveBeenCalledOnce()
        expect(out).toHaveBeenCalledTimes(2)
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test('a missing measure cannot turn a displaced release into a tap', async () => {
    vi.useFakeTimers()
    const press = vi.fn()
    const out = vi.fn()
    const tree = await render(<View onPress={press} onPressOut={out} />)
    try {
      const host = responderNode(tree)
      const down = pressEvent()
      down.currentTarget.measure = (callback) => {
        setTimeout(() => callback(0, 0, 100, 100, 0, 0), 100)
      }
      const finish = async (x: number) => {
        const up = pressEvent(x, 10)
        up.currentTarget = down.currentTarget
        up.nativeEvent.touches = []
        await act(async () => {
          host.props.onResponderGrant(down)
          host.props.onResponderRelease(up)
        })
      }
      await finish(200)
      expect(press).not.toHaveBeenCalled()
      expect(out).toHaveBeenCalledOnce()
      await finish(12)
      vi.runAllTimers()
      expect(press).toHaveBeenCalledOnce()
      expect(out).toHaveBeenCalledTimes(2)
    } finally {
      await act(async () => tree.unmount())
    }
  })

  const timings = [
    { delayPressIn: 0, delayPressOut: 0 },
    { delayPressIn: 150, delayPressOut: 0 },
    { delayPressIn: 0, delayPressOut: 150 },
  ]
  test.each(timings)(
    'checks final travel with feedback delays of $delayPressIn ms in and $delayPressOut ms out',
    async (timing) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const move = vi.fn()
      const begin = vi.fn()
      const tree = await render(
        <View
          onPress={press}
          onPressIn={begin}
          onResponderMove={move}
          delayPressIn={timing.delayPressIn}
          delayPressOut={timing.delayPressOut}
        />
      )
      try {
        const host = responderNode(tree)
        for (const x of [118, 121]) {
          const up = pressEvent(x, 10)
          up.nativeEvent.touches = []
          begin.mockClear()
          await act(async () => {
            host.props.onResponderGrant(pressEvent())
            expect(begin).toHaveBeenCalledTimes(timing.delayPressIn ? 0 : 1)
            host.props.onResponderRelease(up)
            vi.runAllTimers()
          })
          expect(press).toHaveBeenCalledOnce()
          expect(move).not.toHaveBeenCalled()
        }
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test.each(timings)(
    'drops a distant UP after a short MOVE with $delayPressIn ms in and $delayPressOut ms out',
    async (timing) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const tree = await render(<View onPress={press} {...timing} />)
      try {
        const host = responderNode(tree)
        const up = pressEvent(200, 10)
        up.nativeEvent.touches = []
        await act(async () => {
          host.props.onResponderGrant(pressEvent())
          host.props.onResponderMove(pressEvent(11, 10))
          host.props.onResponderRelease(up)
          vi.runAllTimers()
        })
        expect(press).not.toHaveBeenCalled()
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test('explicit zero hit and retention insets keep adjacent cells independent after layout', async () => {
    const press = vi.fn()
    const layout = vi.fn()
    const tree = await render(
      <View
        width={20}
        height={23}
        hitSlop={0}
        pressRetentionOffset={0}
        onPress={press}
        onLayout={layout}
      />
    )
    try {
      const host = responderNode(tree)
      await act(async () => {
        host.props.onLayout({ nativeEvent: { layout: { width: 20, height: 23 } } })
      })
      expect(layout).toHaveBeenCalledOnce()
      expect(host.props.hitSlop).toBe(0)
      for (const x of [30, 19]) {
        const down = pressEvent()
        down.currentTarget.measure = (callback) => callback(0, 0, 20, 23, 0, 0)
        const up = pressEvent(x, 10)
        up.currentTarget = down.currentTarget
        up.nativeEvent.touches = []
        await act(async () => {
          host.props.onResponderGrant(down)
          host.props.onResponderRelease(up)
        })
        expect(press).toHaveBeenCalledTimes(x === 19 ? 1 : 0)
      }
    } finally {
      await act(async () => tree.unmount())
    }
  })

  test.each(['timer', 'queued'] as const)(
    'a %s hold cannot resume after crossing and returning over a cell edge',
    async (delivery) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const hold = vi.fn()
      const tree = await render(
        <View hitSlop={0} pressRetentionOffset={0} onPress={press} onLongPress={hold} />
      )
      try {
        const host = responderNode(tree)
        const down = pressEvent(19, 10)
        down.currentTarget.measure = (callback) => callback(0, 0, 20, 23, 0, 0)
        const point = (x: number) => {
          const event = pressEvent(x, 10)
          event.currentTarget = down.currentTarget
          return event
        }
        const up = point(19)
        up.nativeEvent.touches = []
        up.nativeEvent.timestamp = down.nativeEvent.timestamp + 880
        await act(async () => {
          host.props.onResponderGrant(down)
          host.props.onResponderMove(point(21))
          host.props.onResponderMove(point(19))
          if (delivery === 'timer') vi.advanceTimersByTime(880)
          expect(hold).not.toHaveBeenCalled()
          host.props.onResponderRelease(up)
          vi.runAllTimers()
        })
        expect(hold).not.toHaveBeenCalled()
        expect(press).toHaveBeenCalledExactlyOnceWith(up)
        // The same movement towards the interior must still allow a hold.
        const fresh = point(19)
        const release = point(19)
        release.nativeEvent.touches = []
        release.nativeEvent.timestamp = fresh.nativeEvent.timestamp + 880
        await act(async () => {
          host.props.onResponderGrant(fresh)
          host.props.onResponderMove(point(17))
          host.props.onResponderMove(point(19))
          if (delivery === 'timer') vi.advanceTimersByTime(880)
          host.props.onResponderRelease(release)
          vi.runAllTimers()
        })
        expect(hold).toHaveBeenCalledExactlyOnceWith(fresh)
        expect(press).toHaveBeenCalledOnce()
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test.each(['attach', 'restore'] as const)(
    'cannot %s a tap during a contact that retains a hold action',
    async (phase) => {
      vi.useFakeTimers()
      const tap = vi.fn()
      const hold = vi.fn()
      const control = (enabled: boolean) => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <View testID="record" onPress={enabled ? tap : undefined} onLongPress={hold} />
        </ThestralUIProvider>
      )
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(control(phase === 'restore'))
      })
      try {
        const host = () => responderNode(tree).props
        const down = pressEvent()
        await act(async () => host().onResponderGrant(down))
        if (phase === 'restore') await act(async () => tree.update(control(false)))
        await act(async () => tree.update(control(true)))
        await act(async () => host().onResponderRelease(releaseAfter(down, 80)))
        expect(tap).not.toHaveBeenCalled()
        expect(hold).not.toHaveBeenCalled()
        const fresh = pressEvent()
        await act(async () => {
          host().onResponderGrant(fresh)
          host().onResponderRelease(releaseAfter(fresh, 80))
        })
        expect(tap).toHaveBeenCalledOnce()
        await act(async () => host().onClick(pressEvent()))
        expect(tap).toHaveBeenCalledTimes(2)
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test('a native boundary that takes ownership after grant preempts the hold timer', async () => {
    vi.useFakeTimers()
    const tap = vi.fn()
    const hold = vi.fn()
    const out = vi.fn()
    const tree = await render(<View onPress={tap} onLongPress={hold} onPressOut={out} />)
    const host = responderNode(tree)
    const down = pressEvent()
    await act(async () => host.props.onResponderGrant(down))
    const owner = unstable_claimExternalPressOwnership('menu')
    try {
      await act(async () => {
        vi.advanceTimersByTime(700)
        host.props.onResponderRelease(releaseAfter(down, 700))
      })
      expect(hold).not.toHaveBeenCalled()
      expect(tap).not.toHaveBeenCalled()
      expect(out).toHaveBeenCalledOnce()
    } finally {
      unstable_releaseExternalPressOwnership(owner)
      await act(async () => tree.unmount())
    }
  })

  test.each([9, 11])(
    'a %i dp excursion during delayed feedback has the same hold limit as an immediate press',
    async (distance) => {
      vi.useFakeTimers()
      const tap = vi.fn()
      const hold = vi.fn()
      const tree = await render(
        <View onPress={tap} onLongPress={hold} delayPressIn={150} />
      )
      try {
        const host = responderNode(tree)
        const down = pressEvent()
        await act(async () => {
          host.props.onResponderGrant(down)
          vi.advanceTimersByTime(50)
          host.props.onResponderMove(pressEvent(10 + distance, 10))
          host.props.onResponderMove(pressEvent())
          vi.advanceTimersByTime(650)
          host.props.onResponderRelease(releaseAfter(down, 700))
        })
        expect(hold).toHaveBeenCalledTimes(distance < 10 ? 1 : 0)
        expect(tap).toHaveBeenCalledTimes(distance < 10 ? 0 : 1)
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )

  test('movement after a delivered hold cannot re-enable the tap on release', async () => {
    vi.useFakeTimers()
    const tap = vi.fn()
    const hold = vi.fn()
    const tree = await render(
      <View onPress={tap} onLongPress={hold} delayPressIn={150} />
    )
    try {
      const host = responderNode(tree)
      const down = pressEvent()
      await act(async () => {
        host.props.onResponderGrant(down)
        vi.advanceTimersByTime(550)
        host.props.onResponderMove(pressEvent(25, 10))
        host.props.onResponderMove(pressEvent())
        host.props.onResponderRelease(releaseAfter(down, 700))
      })
      expect(hold).toHaveBeenCalledOnce()
      expect(tap).not.toHaveBeenCalled()
    } finally {
      await act(async () => tree.unmount())
    }
  })

  test('removing a hold action before release cannot also trigger the tap', async () => {
    vi.useFakeTimers()
    const press = vi.fn()
    const hold = vi.fn()
    const target = (enabled: boolean) => (
      <ThestralUIProvider config={conf} defaultTheme="light">
        <View onPress={press} onLongPress={enabled ? hold : undefined} />
      </ThestralUIProvider>
    )
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(target(true))
    })
    try {
      const down = pressEvent()
      await act(async () => {
        responderNode(tree).props.onResponderGrant(down)
        vi.advanceTimersByTime(600)
      })
      expect(hold).toHaveBeenCalledOnce()
      await act(async () => tree.update(target(false)))
      await act(async () => {
        responderNode(tree).props.onResponderRelease(releaseAfter(down, 880))
        vi.runAllTimers()
      })
      expect(press).not.toHaveBeenCalled()
      await act(async () => responderNode(tree).props.onClick(pressEvent()))
      expect(press).toHaveBeenCalledOnce()
    } finally {
      await act(async () => tree.unmount())
    }
  })

  test.each(['timer', 'queued release'] as const)(
    'a disabled and reactivated target cannot inherit a previous contact on %s',
    async (delivery) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const hold = vi.fn()
      const control = (enabled: boolean) => (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <View testID="reused" disabled={!enabled} onPress={press} onLongPress={hold} />
        </ThestralUIProvider>
      )
      let tree!: TestRenderer.ReactTestRenderer
      await act(async () => {
        tree = TestRenderer.create(control(false))
      })
      expect(hostByTestID(tree, 'reused').props.onResponderGrant).toBeUndefined()
      await act(async () => tree.update(control(true)))
      const down = pressEvent()
      await act(async () => responderNode(tree).props.onResponderGrant(down))
      await act(async () => tree.update(control(false)))
      await act(async () => tree.update(control(true)))
      await act(async () => {
        if (delivery === 'timer') vi.advanceTimersByTime(880)
        responderNode(tree).props.onResponderRelease(releaseAfter(down, 880))
        vi.runAllTimers()
      })
      expect(press).not.toHaveBeenCalled()
      expect(hold).not.toHaveBeenCalled()
      const fresh = pressEvent()
      await act(async () => {
        const host = responderNode(tree)
        host.props.onResponderGrant(fresh)
        host.props.onResponderRelease(releaseAfter(fresh, 80))
        vi.runAllTimers()
      })
      expect(press).toHaveBeenCalledOnce()
      expect(hold).not.toHaveBeenCalled()
      await act(async () => tree.unmount())
    }
  )

  test('does not replay a timed hold or turn a later reader click into another hold', async () => {
    vi.useFakeTimers()
    const press = vi.fn()
    const hold = vi.fn()
    const tree = await render(<View onPress={press} onLongPress={hold} />)
    const host = responderNode(tree)
    const down = pressEvent()
    await act(async () => {
      host.props.onResponderGrant(down)
      vi.advanceTimersByTime(880)
      host.props.onResponderRelease(releaseAfter(down, 880))
    })
    expect(hold).toHaveBeenCalledExactlyOnceWith(down)
    expect(press).not.toHaveBeenCalled()
    const click = pressEvent()
    await act(async () => host.props.onClick(click))
    expect(press).toHaveBeenCalledExactlyOnceWith(click)
    expect(hold).toHaveBeenCalledOnce()
    await act(async () => tree.unmount())
  })

  test.each([9, 11])(
    'retains the native hold distance after a %i dp excursion and return',
    async (distance) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const hold = vi.fn()
      const tree = await render(<View onPress={press} onLongPress={hold} />)
      const host = responderNode(tree)
      const down = pressEvent()
      await act(async () => {
        host.props.onResponderGrant(down)
        host.props.onResponderMove(pressEvent(10 + distance, 10))
        host.props.onResponderMove(pressEvent())
        host.props.onResponderRelease(releaseAfter(down, 880))
        vi.runAllTimers()
      })
      // A move just past the long-press limit stays in the wider tap region.
      expect(hold).toHaveBeenCalledTimes(distance < 10 ? 1 : 0)
      expect(press).toHaveBeenCalledTimes(distance < 10 ? 0 : 1)
      await act(async () => tree.unmount())
    }
  )

  test.each(['drag', 'terminate', 'second finger'])(
    'keeps %s cancellation authoritative when the release was queued',
    async (reason) => {
      vi.useFakeTimers()
      const press = vi.fn()
      const hold = vi.fn()
      const tree = await render(<View onPress={press} onLongPress={hold} />)
      const host = responderNode(tree)
      const down = pressEvent()
      await act(async () => {
        host.props.onResponderGrant(down)
        if (reason === 'drag') host.props.onResponderMove(pressEvent(200, 200))
        if (reason === 'terminate') host.props.onResponderTerminate(pressEvent())
        if (reason === 'second finger') {
          const second = pressEvent()
          second.nativeEvent.touches.push({ pageX: 30, pageY: 40 })
          host.props.onResponderStart(second)
        }
        host.props.onResponderRelease(releaseAfter(down, 880))
        vi.runAllTimers()
      })
      expect(press).not.toHaveBeenCalled()
      expect(hold).not.toHaveBeenCalled()
      await act(async () => tree.unmount())
    }
  )
})

describe('Android menu rows during layout changes', () => {
  test.each(['move', 'release', 'return'] as const)(
    'a drag that ends inside the moving row is cancelled on %s',
    async (sample) => {
      const choose = vi.fn()
      const out = vi.fn()
      const tree = await render(
        <View role="menuitem" onPress={choose} onPressOut={out} />
      )
      try {
        const host = responderNode(tree)
        // Expanding a fitted sheet moves the disclosure into the path of a swipe.
        // The pointer can finish inside the same row at its new position.
        const down = pressEvent(218, 713)
        const up = pressEvent(218, sample === 'return' ? 713 : 338)
        let top = 647
        down.currentTarget.measure = (measure) => measure(0, 0, 411, 78, 0, top)
        up.currentTarget = down.currentTarget
        up.nativeEvent.touches = []
        await act(async () => {
          host.props.onResponderGrant(down)
          if (sample !== 'release') host.props.onResponderMove(pressEvent(218, 693))
          if (sample === 'return') host.props.onResponderMove(pressEvent(218, 713))
          else top = 333
          host.props.onResponderRelease(up)
        })
        expect(choose).not.toHaveBeenCalled()
        expect(out).toHaveBeenCalledOnce()
        await act(async () => {
          host.props.onResponderGrant(pressEvent(10, 10))
          const tap = pressEvent(16, 18)
          tap.nativeEvent.touches = []
          host.props.onResponderRelease(tap)
        })
        expect(choose).toHaveBeenCalledOnce()
        expect(out).toHaveBeenCalledTimes(2)
        await act(async () => host.props.onClick(pressEvent()))
        expect(choose).toHaveBeenCalledTimes(2)
      } finally {
        await act(async () => tree.unmount())
      }
    }
  )
})

test('disabling a pressed target retires the grant even after re-enabling', async () => {
  const press = vi.fn()
  const target = (disabled: boolean) => (
    <ThestralUIProvider config={conf}>
      <View disabled={disabled} onPress={press} />
    </ThestralUIProvider>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(target(false))
  })
  await act(async () => responderNode(tree).props.onResponderGrant(pressEvent()))
  await act(async () => tree.update(target(true)))
  await act(async () => tree.update(target(false)))
  await act(async () => responderNode(tree).props.onResponderRelease(pressEvent()))
  expect(press).not.toHaveBeenCalled()
  await act(async () => tree.unmount())
})
