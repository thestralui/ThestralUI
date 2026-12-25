import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createThestralUI, styled } from '@thestralui/core'
import {
  getGestureHandler,
  unstable_claimExternalPressOwnership,
  unstable_releaseExternalPressOwnership,
} from '@thestralui/native'
import type { ReactNode } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

// A press look is driven by a single pressIn/pressOut pair. These tests pin the
// two ways that pair used to break and leave a row latched in its press wash:
//  * the Manual observer (press-clause-only views) losing the release event
//  * the responder path (real onPress) dropping onPressOut when external press
//    ownership is claimed mid-press or when a grant interrupts a pending release

const conf = createThestralUI(getDefaultThestralUIConfig('native'))
const GESTURE_ENABLED_FREEZE_KEY = '__thestralui_gesture_enabled_freeze__'

function resetGestureHandlerFreeze() {
  delete (globalThis as any)[GESTURE_ENABLED_FREEZE_KEY]
}

function createGestureStub() {
  const gesture: any = {}
  for (const method of [
    'runOnJS',
    'maxDuration',
    'minDuration',
    'manualActivation',
    'hitSlop',
    'onBegin',
    'onStart',
    'onEnd',
    'onFinalize',
    'onTouchesDown',
    'onTouchesMove',
    'onTouchesUp',
    'onTouchesCancelled',
  ]) {
    gesture[method] = () => gesture
  }
  return gesture
}

// captures the callbacks ThestralUI registers on the Manual observer so the test
// can drive them directly (standing in for RNGH's native touch pipeline).
function captureManualObserver() {
  const capture: Record<string, (e?: any) => void> = {}
  const gesture: any = {}
  for (const method of ['runOnJS', 'manualActivation', 'hitSlop', 'maxDuration']) {
    gesture[method] = () => gesture
  }
  for (const method of [
    'onTouchesDown',
    'onTouchesUp',
    'onTouchesCancelled',
    'onFinalize',
  ]) {
    gesture[method] = (fn: (e?: any) => void) => {
      capture[method] = fn
      return gesture
    }
  }
  return { capture, gesture }
}

function setGestureHandlerEnabled(
  enabled: boolean,
  GestureDetector?: any,
  GestureOverrides?: Record<string, any>
) {
  getGestureHandler().set({
    enabled,
    GestureDetector: enabled ? GestureDetector : null,
    Gesture: enabled
      ? {
          Tap: createGestureStub,
          LongPress: createGestureStub,
          Manual: createGestureStub,
          Exclusive: (...gestures: any[]) => gestures[0],
          ...GestureOverrides,
        }
      : null,
    ScrollView: null,
    RootView: null,
  })
}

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

beforeEach(() => {
  resetGestureHandlerFreeze()
  setGestureHandlerEnabled(false)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  resetGestureHandlerFreeze()
  setGestureHandlerEnabled(false)
})

describe('Manual press observer pairs pressIn with one pressOut', () => {
  async function renderPressRow() {
    const { capture, gesture } = captureManualObserver()
    setGestureHandlerEnabled(true, ({ children }: { children: ReactNode }) => children, {
      Manual: () => gesture,
    })
    const rendered = await render(<View testID="row" background="white press:red" />)
    return { rendered, capture }
  }

  test('touch down shows the wash and touch up clears it', async () => {
    const { rendered, capture } = await renderPressRow()

    await act(async () => capture.onTouchesDown())
    expect(backgroundOf(rendered, 'row')).toBe('red')

    await act(async () => capture.onTouchesUp())
    expect(backgroundOf(rendered, 'row')).not.toBe('red')
  })

  test('a release RNGH never delivers as a touch event is cleared by onFinalize', async () => {
    const { rendered, capture } = await renderPressRow()

    await act(async () => capture.onTouchesDown())
    expect(backgroundOf(rendered, 'row')).toBe('red')

    // the gesture ends/cancels without a touch-up reaching JS
    await act(async () => capture.onFinalize())
    expect(backgroundOf(rendered, 'row')).not.toBe('red')
  })

  test('overlapping touch-downs still clear on the single up that follows', async () => {
    const { rendered, capture } = await renderPressRow()

    await act(async () => {
      capture.onTouchesDown()
      capture.onTouchesDown()
    })
    expect(backgroundOf(rendered, 'row')).toBe('red')

    await act(async () => capture.onTouchesUp())
    expect(backgroundOf(rendered, 'row')).not.toBe('red')
  })

  test('touch cancel clears the wash', async () => {
    const { rendered, capture } = await renderPressRow()

    await act(async () => capture.onTouchesDown())
    expect(backgroundOf(rendered, 'row')).toBe('red')

    await act(async () => capture.onTouchesCancelled())
    expect(backgroundOf(rendered, 'row')).not.toBe('red')
  })
})

test('a material-owned press keeps its frame styles while delivering actions', async () => {
  const Material = styled(View, {}, { ownsNativePress: 'accessible' })
  const onPress = vi.fn()
  const onPressIn = vi.fn()
  const rendered = await render(
    <Material
      accessible
      testID="material"
      opacity="1 press:0.4"
      background="white active:red"
      onPressIn={onPressIn}
      onPress={onPress}
    />
  )
  const node = responderNode(rendered)
  await act(async () => node.props.onResponderGrant(pressEvent()))
  expect(onPressIn).toHaveBeenCalledTimes(1)
  expect(flattenStyle(hostByTestID(rendered, 'material').props.style)).toMatchObject({
    opacity: 1,
    backgroundColor: '#fff',
  })
  await act(async () => node.props.onResponderRelease(pressEvent()))
  expect(onPress).toHaveBeenCalledTimes(1)
  await act(async () => rendered.unmount())
})

test('the held style lasts through long press until the responder releases', async () => {
  vi.useFakeTimers()
  const longPress = vi.fn()
  const tree = await render(
    <View testID="hold" opacity="1 press:0.4" onLongPress={longPress} />
  )
  const node = responderNode(tree)
  await act(async () => node.props.onResponderGrant(pressEvent()))
  await act(async () => {
    vi.advanceTimersByTime(600)
  })
  expect(longPress).toHaveBeenCalledTimes(1)
  expect(flattenStyle(hostByTestID(tree, 'hold').props.style).opacity).toBe(0.4)
  await act(async () => node.props.onResponderRelease(pressEvent()))
  expect(flattenStyle(hostByTestID(tree, 'hold').props.style).opacity).toBe(1)
  await act(async () => tree.unmount())
})

describe('responder press events pair pressIn with one pressOut', () => {
  test('release while external ownership is held still fires onPressOut', async () => {
    vi.useFakeTimers()
    setGestureHandlerEnabled(true, ({ children }: { children: ReactNode }) => children)

    const onPressIn = vi.fn()
    const onPressOut = vi.fn()
    const rendered = await render(
      <View
        testID="row"
        onPress={() => {}}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      />
    )
    const responder = responderNode(rendered)

    await act(async () => {
      responder.props.onResponderGrant(pressEvent())
    })
    expect(onPressIn).toHaveBeenCalledTimes(1)

    // a native menu boundary claims press ownership *after* this press started
    const owner = unstable_claimExternalPressOwnership('pairing-test')
    await act(async () => {
      responder.props.onResponderRelease(pressEvent())
      vi.runAllTimers()
    })
    unstable_releaseExternalPressOwnership(owner, 'pairing-test')

    expect(onPressOut).toHaveBeenCalledTimes(1)
  })

  test('a grant blocked by external ownership still flushes the prior pending release', async () => {
    vi.useFakeTimers()
    setGestureHandlerEnabled(true, ({ children }: { children: ReactNode }) => children)

    const onPressIn = vi.fn()
    const onPressOut = vi.fn()
    const rendered = await render(
      // delayPressOut holds the pressOut open so the next grant can race it
      <View
        testID="row"
        delayPressOut={200}
        onPress={() => {}}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      />
    )
    const responder = responderNode(rendered)

    await act(async () => {
      responder.props.onResponderGrant(pressEvent())
    })
    await act(async () => {
      responder.props.onResponderRelease(pressEvent())
    })
    // the release is still waiting in the delayed pressOut timer here
    expect(onPressOut).not.toHaveBeenCalled()

    const owner = unstable_claimExternalPressOwnership('pairing-test')
    await act(async () => {
      responder.props.onResponderGrant(pressEvent())
    })
    unstable_releaseExternalPressOwnership(owner, 'pairing-test')

    expect(onPressIn).toHaveBeenCalledTimes(1)
    expect(onPressOut).toHaveBeenCalledTimes(1)
  })

  test('terminate after a scheduled release fires onPressOut exactly once', async () => {
    vi.useFakeTimers()
    setGestureHandlerEnabled(true, ({ children }: { children: ReactNode }) => children)

    const onPressOut = vi.fn()
    const rendered = await render(
      <View testID="row" delayPressOut={200} onPress={() => {}} onPressOut={onPressOut} />
    )
    const responder = responderNode(rendered)

    await act(async () => {
      responder.props.onResponderGrant(pressEvent())
      responder.props.onResponderRelease(pressEvent())
      responder.props.onResponderTerminate(pressEvent())
      vi.runAllTimers()
    })

    expect(onPressOut).toHaveBeenCalledTimes(1)
  })

  test('dragging outside cancels the action and leaves one matched press pair', async () => {
    vi.useFakeTimers()
    const onPress = vi.fn()
    const onPressIn = vi.fn()
    const onPressOut = vi.fn()
    const rendered = await render(
      <View onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} />
    )
    const responder = responderNode(rendered)
    await act(async () => {
      responder.props.onResponderGrant(pressEvent())
      responder.props.onResponderMove(pressEvent(200, 200))
      responder.props.onResponderRelease(pressEvent(200, 200))
      vi.runAllTimers()
    })
    expect(onPress).not.toHaveBeenCalled()
    expect(onPressIn).toHaveBeenCalledTimes(1)
    expect(onPressOut).toHaveBeenCalledTimes(1)
  })

  test('a normal press fires one pressIn, one press, one pressOut', async () => {
    vi.useFakeTimers()
    setGestureHandlerEnabled(true, ({ children }: { children: ReactNode }) => children)

    const onPressIn = vi.fn()
    const onPress = vi.fn()
    const onPressOut = vi.fn()
    const rendered = await render(
      <View
        testID="row"
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      />
    )
    const responder = responderNode(rendered)

    await act(async () => {
      responder.props.onResponderGrant(pressEvent())
      responder.props.onResponderRelease(pressEvent())
      vi.runAllTimers()
    })

    expect(onPressIn).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onPressOut).toHaveBeenCalledTimes(1)
  })
})

test('pressing an independent button leaves its passive panel at rest', async () => {
  const { capture, gesture } = captureManualObserver()
  setGestureHandlerEnabled(true, ({ children }: { children: ReactNode }) => children, {
    Manual: () => gesture,
  })
  const action = vi.fn()
  const rendered = await render(
    <View testID="panel" background="white press:red" scale="press:0.97">
      <View testID="button" role="button" onPress={action} />
    </View>
  )
  const panelStyle = () => flattenStyle(hostByTestID(rendered, 'panel').props.style)
  const initial = panelStyle()
  const button = hostByTestID(rendered, 'button')
  await act(async () => {
    capture.onTouchesDown?.()
    button.props.onResponderGrant(pressEvent())
  })
  expect(panelStyle()).toEqual(initial)
  await act(async () => {
    capture.onTouchesUp?.()
    button.props.onResponderRelease(pressEvent())
  })
  expect(action).toHaveBeenCalledOnce()
  await act(async () => rendered.unmount())
})

test.each([
  [true, true],
  [true, false],
  [false, true],
  [false, false],
])(
  'a passive panel gives feedback only for an unclaimed touch (RNGH %s, wrapped %s)',
  async (enabled, wrapped) => {
    const { capture, gesture } = captureManualObserver()
    setGestureHandlerEnabled(
      enabled,
      ({ children }: { children: ReactNode }) => children,
      {
        Manual: () => gesture,
      }
    )
    const action = vi.fn()
    function Button() {
      return <View testID="action" onPress={action} />
    }
    const rendered = await render(
      <View testID="panel" background="white press:red">
        {wrapped ? <Button /> : <View testID="action" onPress={action} />}
      </View>
    )
    const panel = () => hostByTestID(rendered, 'panel').props
    const child = () => hostByTestID(rendered, 'action').props
    const touch = async (button: boolean) => {
      const down = pressEvent()
      await act(async () => {
        capture.onTouchesDown?.()
        // Responder negotiation stops at the first claim. The touch itself
        // bubbles through every parent regardless of the responder.
        if (button && child().onStartShouldSetResponder(down)) {
          child().onResponderGrant(down)
        } else {
          expect(panel().onStartShouldSetResponder?.(down)).toBeFalsy()
        }
        panel().onTouchStart?.(down)
      })
      expect(backgroundOf(rendered, 'panel')).toBe(button ? '#fff' : 'red')
      await act(async () => {
        capture.onTouchesUp?.()
        if (button) child().onResponderRelease(pressEvent())
        panel().onTouchEnd?.(pressEvent())
      })
      expect(backgroundOf(rendered, 'panel')).toBe('#fff')
    }
    await touch(true)
    await touch(false)
    expect(action).toHaveBeenCalledOnce()
    await act(async () => rendered.unmount())
  }
)
