import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { View } from 'react-native'
import { act, render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { nativeControlTarget } from '@thestralui/ui/components/native-control-target.native'
import { Slider } from '@thestralui/ui/components/forms/slider/slider.parts'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test.each([
  { min: 0.25, step: 0.5, max: 2.25, first: 0.75, middle: 1.25 },
  { min: 0, step: 1e-7, max: 4e-7, first: 1e-7, middle: 2e-7 },
])(
  'Android drag and repeated TalkBack steps agree at $step',
  ({ min, step, max, first, middle }) => {
    const change = vi.fn()
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider
          testID="track"
          dir="rtl"
          min={min}
          max={max}
          step={step}
          defaultValue={[min]}
          onValueChange={change}
        >
          <Slider.Thumb testID="thumb" aria-label="Radius" />
        </Slider>
      </ThestralUIProvider>,
      {
        createNodeMock: () => ({
          measure: (done: (...args: number[]) => void) => done(0, 0, 100, 44, 10, 0),
        }),
      }
    )
    const host = (id: string) =>
      page.UNSAFE_root.find(
        (node) => typeof node.type === 'string' && node.props.testID === id
      )
    const thumb = () => host('thumb').props
    const responder = () =>
      page.UNSAFE_root.find(
        (node) =>
          typeof node.type === 'string' && node.props.onMoveShouldSetResponderCapture
      ).props
    const start = () =>
      act(() => responder().onResponderGrant({ nativeEvent: { locationX: 75 } }))
    // Before Android supplies a nonzero measurement, a touch has no position.
    start()
    expect(change).not.toHaveBeenCalled()
    act(() =>
      host('track').props.onLayout({
        nativeEvent: { layout: { width: 100, height: 44 } },
      })
    )
    start()
    expect(change).toHaveBeenLastCalledWith([first])
    act(() =>
      responder().onResponderMove({
        nativeEvent: { pageX: 60 },
        stopPropagation() {},
      })
    )
    expect(change).toHaveBeenLastCalledWith([middle])
    // Android resolves the slider role to an adjustable SeekBar. Setting
    // the legacy tag as well makes the delegate reject a handled action.
    expect(thumb().role).toBe('slider')
    expect(thumb().accessibilityRole).toBeUndefined()
    expect(thumb().accessible).toBe(true)
    expect(thumb().accessibilityActions).toEqual([
      { name: 'increment' },
      { name: 'decrement' },
    ])
    expect(thumb()['aria-valuetext']).toBe('50%')
    const adjust = (actionName: string) =>
      act(() => thumb().onAccessibilityAction({ nativeEvent: { actionName } }))
    adjust('decrement')
    expect(change).toHaveBeenLastCalledWith([first])
    adjust('decrement')
    adjust('decrement')
    expect(change).toHaveBeenLastCalledWith([min])
    adjust('increment')
    expect(change.mock.calls.map(([value]) => value)).toEqual([
      [first],
      [middle],
      [first],
      [min],
      [first],
    ])
  }
)

test('Android releases a fixed, empty or disabled range and restores its controls', () => {
  const change = vi.fn()
  const scene = (value: number[], max: number, disabled = false) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider value={value} min={5} max={max} disabled={disabled} onValueChange={change}>
        <Slider.Thumb testID="thumb" aria-label="Guests" />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene([5], 5))
  const thumb = () =>
    page.UNSAFE_root.findAll(
      (node) => typeof node.type === 'string' && node.props.testID === 'thumb'
    )[0]?.props
  const claimsTouch = () =>
    page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.onStartShouldSetResponder
    ).props.onStartShouldSetResponder()
  expect(thumb()['aria-valuetext']).toBe('5')
  expect(thumb().accessibilityActions).toEqual([])
  expect(claimsTouch()).toBe(false)
  page.rerender(scene([], 10))
  expect(thumb()).toBeUndefined()
  expect(claimsTouch()).toBe(false)
  page.rerender(scene([6], 10, true))
  expect(thumb().accessibilityActions).toEqual([])
  expect(claimsTouch()).toBe(false)
  act(() => thumb().onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }))
  expect(change).not.toHaveBeenCalled()
  page.rerender(scene([6], 10))
  expect(claimsTouch()).toBe(true)
  act(() => thumb().onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }))
  expect(change).toHaveBeenCalledWith([7])
})

test('Android allows exactly one decimal tick between two adjustable thumbs', () => {
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider
        min={0.1}
        max={0.5}
        step={0.1}
        minStepsBetweenThumbs={1}
        defaultValue={[0.1, 0.3]}
        onValueChange={change}
      >
        <Slider.Thumb index={0} testID="low" />
        <Slider.Thumb index={1} testID="high" />
      </Slider>
    </ThestralUIProvider>
  )
  const adjust = (id: string, actionName: string) =>
    act(() => {
      const thumb = page.UNSAFE_root.find(
        (node) => typeof node.type === 'string' && node.props.testID === id
      )
      thumb.props.onAccessibilityAction({ nativeEvent: { actionName } })
    })
  adjust('low', 'increment')
  expect(change).toHaveBeenLastCalledWith([0.2, 0.3])
  adjust('low', 'increment')
  expect(change).toHaveBeenCalledTimes(1)
  adjust('high', 'increment')
  adjust('low', 'increment')
  expect(change.mock.calls).toEqual([[[0.2, 0.3]], [[0.2, 0.4]], [[0.3, 0.4]]])
})

test('Android retains the center and reachable endpoints when a signed span overflows', () => {
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider
        min={-1e308}
        max={1e308}
        step={5e307}
        defaultValue={[0]}
        onValueChange={change}
        testID="wide-track"
      >
        <Slider.Track>
          <Slider.TrackActive testID="wide-fill" />
        </Slider.Track>
        <Slider.Thumb testID="wide-thumb" />
      </Slider>
    </ThestralUIProvider>,
    {
      createNodeMock: () => ({
        measure: (done: (...args: number[]) => void) => done(0, 0, 100, 48, 10, 0),
      }),
    }
  )
  const host = (id: string) =>
    page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    ).props
  const responder = () =>
    page.UNSAFE_root.find(
      (node) =>
        typeof node.type === 'string' && node.props.onMoveShouldSetResponderCapture
    ).props
  act(() =>
    host('wide-track').onLayout({ nativeEvent: { layout: { width: 100, height: 48 } } })
  )
  expect(host('wide-thumb')['aria-valuetext']).toBe('50%')
  expect(host('wide-fill').style).toMatchObject({ right: '50%' })
  act(() => responder().onResponderGrant({ nativeEvent: { locationX: 100 } }))
  expect(change).toHaveBeenLastCalledWith([1e308])
  expect(host('wide-thumb')['aria-valuetext']).toBe('100%')
  act(() =>
    host('wide-thumb').onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } })
  )
  expect(change).toHaveBeenLastCalledWith([5e307])
  act(() =>
    responder().onResponderMove({ nativeEvent: { pageX: 10 }, stopPropagation() {} })
  )
  expect(change).toHaveBeenLastCalledWith([-1e308])
  expect(host('wide-thumb')['aria-valuetext']).toBe('0%')
})

test('Android remeasures a collapsed vertical track before accepting drags again', () => {
  let height = 100
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider
        min={0.25}
        max={1.25}
        step={0.25}
        orientation="vertical"
        defaultValue={[0.25]}
        onValueChange={change}
        testID="column"
      >
        <Slider.Thumb testID="level" />
      </Slider>
    </ThestralUIProvider>,
    {
      createNodeMock: () => ({
        measure: (done: (...args: number[]) => void) => done(0, 0, 48, height, 0, 20),
      }),
    }
  )
  const measure = () =>
    act(() =>
      page.UNSAFE_root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'column'
      ).props.onLayout({ nativeEvent: { layout: { width: 48, height } } })
    )
  const move = (pageY: number) =>
    act(() =>
      page.UNSAFE_root.find(
        (node) =>
          typeof node.type === 'string' && node.props.onMoveShouldSetResponderCapture
      ).props.onResponderMove({ nativeEvent: { pageY }, stopPropagation() {} })
    )
  measure()
  move(70)
  expect(change).toHaveBeenLastCalledWith([0.75])
  height = 0
  measure()
  move(20)
  expect(change).toHaveBeenCalledTimes(1)
  height = 200
  measure()
  move(70)
  expect(change).toHaveBeenLastCalledWith([1])
})

test('Android controlled thumbs do not publish a blocked step or replay it after editing resumes', () => {
  const change = vi.fn()
  const scene = (value: number[], disabled = false) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider
        min={0.25}
        max={1.25}
        step={0.25}
        minStepsBetweenThumbs={1}
        value={value}
        disabled={disabled}
        onValueChange={change}
      >
        <Slider.Thumb index={0} testID="first" />
        <Slider.Thumb index={1} testID="last" />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene([0.25, 0.5]))
  const action = (id: string) =>
    page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    ).props.onAccessibilityAction
  const adjust = (id: string, actionName: string) =>
    action(id)({ nativeEvent: { actionName } })
  const delayed = action('last')
  act(() => {
    adjust('first', 'decrement')
    adjust('first', 'increment')
    adjust('last', 'decrement')
  })
  expect(change).not.toHaveBeenCalled()
  page.rerender(scene([0.25, 1.25], true))
  act(() => delayed({ nativeEvent: { actionName: 'decrement' } }))
  expect(change).not.toHaveBeenCalled()
  page.rerender(scene([0.25, 1.25]))
  act(() => delayed({ nativeEvent: { actionName: 'decrement' } }))
  expect(change.mock.calls).toEqual([[[0.25, 1]]])
  page.rerender(scene([0.75, 1]))
  act(() => delayed({ nativeEvent: { actionName: 'decrement' } }))
  expect(change).toHaveBeenCalledTimes(1)
})

test('a delayed TalkBack adjustment respects the current state of just its own thumb', () => {
  const change = vi.fn()
  const scene = (locked: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider min={0} max={10} value={[2, 7]} onValueChange={change}>
        <Slider.Thumb index={0} testID="low" disabled={locked} />
        <Slider.Thumb index={1} testID="high" />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene(false))
  const thumb = (id: string) =>
    page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    ).props
  const increment = { nativeEvent: { actionName: 'increment' } }
  const queued = thumb('low').onAccessibilityAction
  page.rerender(scene(true))
  expect(thumb('low').accessibilityActions).toEqual([])
  act(() => queued(increment))
  expect(change).not.toHaveBeenCalled()
  act(() => thumb('high').onAccessibilityAction(increment))
  expect(change.mock.calls).toEqual([[[2, 8]]])
  page.rerender(scene(false))
  act(() => thumb('low').onAccessibilityAction(increment))
  expect(change.mock.calls).toEqual([[[2, 8]], [[3, 7]]])
})

test('a queued action cannot change a removed or reassigned thumb', () => {
  const change = vi.fn()
  const scene = (index?: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider min={0} max={10} value={[2, 7]} onValueChange={change}>
        {index !== undefined && <Slider.Thumb index={index} testID="adjust" />}
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene(0))
  const callback = () =>
    page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'adjust'
    ).props.onAccessibilityAction
  const increment = { nativeEvent: { actionName: 'increment' } }
  const first = callback()
  page.rerender(scene(1))
  act(() => first(increment))
  expect(change).not.toHaveBeenCalled()
  const second = callback()
  page.rerender(scene())
  act(() => second(increment))
  expect(change).not.toHaveBeenCalled()
  page.rerender(scene(1))
  act(() => callback()(increment))
  expect(change.mock.calls).toEqual([[[2, 8]]])
})

function rangeGesture() {
  const change = vi.fn()
  const finish = vi.fn()
  const scene = (
    lockLow = false,
    disabled = false,
    { lockHigh = false, max = 10, step = 1, dir = 'ltr' as 'ltr' | 'rtl' } = {}
  ) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider
        min={0}
        max={max}
        step={step}
        dir={dir}
        value={[2, 7]}
        disabled={disabled}
        testID="range"
        onValueChange={change}
        onSlideEnd={finish}
      >
        <Slider.Thumb index={0} testID="low" disabled={lockLow} />
        <Slider.Thumb index={1} testID="high" disabled={lockHigh} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene(), {
    createNodeMock: () => ({
      measure: (done: (...args: number[]) => void) => done(0, 0, 100, 48, 0, 0),
    }),
  })
  const host = (id: string) =>
    page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    ).props
  act(() =>
    host('range').onLayout({ nativeEvent: { layout: { width: 100, height: 48 } } })
  )
  const responder = () =>
    page.UNSAFE_root.find(
      (node) =>
        typeof node.type === 'string' && node.props.onMoveShouldSetResponderCapture
    ).props
  function send(name: string, x: number, identifier = 1, fingers = 1) {
    act(() =>
      responder()[name]?.({
        nativeEvent: {
          identifier,
          locationX: x,
          pageX: x,
          touches: Array.from({ length: fingers }, (_, i) => ({ identifier: i + 1 })),
        },
        stopPropagation() {},
      })
    )
  }
  return {
    change,
    finish,
    send,
    host,
    responder,
    update: (...args: Parameters<typeof scene>) => page.rerender(scene(...args)),
  }
}

test('a range with every Android thumb locked yields the gesture to its parent', () => {
  const { update, responder, change, finish, send } = rangeGesture()
  const claims = () => [
    responder().onStartShouldSetResponder(),
    responder().onMoveShouldSetResponder(),
    responder().onMoveShouldSetResponderCapture(),
    !responder().onResponderTerminationRequest(),
  ]
  update(true, false, { lockHigh: true })
  expect(claims()).toEqual([false, false, false, false])
  send('onResponderGrant', 70)
  update(true)
  send('onResponderMove', 80)
  send('onResponderRelease', 80, 1, 0)
  expect(change).not.toHaveBeenCalled()
  expect(finish).not.toHaveBeenCalled()
  expect(claims()).toEqual([true, true, true, true])
  send('onResponderGrant', 80)
  expect(change.mock.calls).toEqual([[[2, 8]]])
})

test.each([
  { binding: { max: 100 }, x: 80, expected: 80 },
  { binding: { step: 2 }, x: 80, expected: 8 },
  { binding: { dir: 'rtl' as const }, x: 10, expected: 9 },
])(
  'Android does not retarget a drag after changing $binding',
  ({ binding, x, expected }) => {
    const { change, finish, send, update } = rangeGesture()
    send('onResponderGrant', 20)
    update(false, false, binding)
    send('onResponderMove', 30)
    send('onResponderRelease', 30, 1, 0)
    expect(change).not.toHaveBeenCalled()
    expect(finish).not.toHaveBeenCalled()
    send('onResponderGrant', x)
    send('onResponderRelease', x, 1, 0)
    expect(change.mock.calls).toEqual([[[2, expected]]])
    expect(finish).toHaveBeenCalledOnce()
  }
)

test.each([
  { orientation: 'horizontal', dir: 'ltr', target: 'track', immediate: false },
  { orientation: 'horizontal', dir: 'rtl', target: 'thumb', immediate: false },
  { orientation: 'vertical', dir: 'ltr', target: 'track', immediate: false },
  { orientation: 'vertical', dir: 'ltr', target: 'thumb', immediate: false },
  { orientation: 'horizontal', dir: 'rtl', target: 'track', immediate: true },
  { orientation: 'vertical', dir: 'ltr', target: 'thumb', immediate: true },
] as const)(
  'Android $orientation $dir $target drags follow a scrolled parent (sync measure $immediate)',
  ({ orientation, dir, target, immediate }) => {
    const change = vi.fn()
    const finish = vi.fn()
    const start = vi.fn()
    const horizontal = orientation === 'horizontal'
    const sign = horizontal && dir === 'ltr' ? 1 : -1
    let offset = 200
    const pending: (() => void)[] = []
    const node = {
      measure(done: (...args: number[]) => void) {
        const atRequest = offset
        const deliver = () => done(0, 0, 100, 100, atRequest, atRequest)
        if (offset === 200 || immediate) deliver()
        else pending.push(deliver)
      },
    }
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider
          testID="scrolled"
          orientation={orientation}
          dir={dir}
          defaultValue={[50]}
          onValueChange={change}
          onSlideStart={start}
          onSlideEnd={finish}
        >
          <Slider.Thumb testID="moving" />
        </Slider>
      </ThestralUIProvider>,
      { createNodeMock: () => node }
    )
    act(() =>
      page.UNSAFE_root.find(
        (n) => typeof n.type === 'string' && n.props.testID === 'scrolled'
      ).props.onLayout({ nativeEvent: { layout: { width: 100, height: 100 } } })
    )
    function send(phase: string, delta: number) {
      const responder = page.UNSAFE_root.find(
        (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
      ).props
      act(() =>
        responder[phase]({
          target: target === 'thumb' ? node : undefined,
          nativeEvent: {
            [horizontal ? 'pageX' : 'pageY']: offset + 50 + sign * delta,
            // A move may hit a different child. Its local coordinate is unrelated to the track.
            [horizontal ? 'locationX' : 'locationY']: delta
              ? 1
              : target === 'thumb' || immediate
                ? 8
                : 50,
          },
          stopPropagation() {},
        })
      )
    }
    // A parent scroll changes the frame's page origin without an onLayout.
    offset = 100
    send('onResponderGrant', 0)
    expect(pending).toHaveLength(immediate ? 0 : 1)
    expect(start).toHaveBeenCalledWith(expect.anything(), 50, target)
    send('onResponderMove', 2)
    expect(change).toHaveBeenLastCalledWith([52])
    act(() => pending.splice(0).forEach((deliver) => deliver()))
    send('onResponderMove', 10)
    send('onResponderRelease', 10)
    expect(change.mock.calls).toEqual([[[52]], [[60]]])
    expect(finish).toHaveBeenLastCalledWith(expect.anything(), 60)
  }
)

test.each([
  { height: 200, value: 0, center: 186 },
  { height: 200, value: 5, center: 186 },
  { height: 200, value: 20, center: 160 },
  { height: 200, value: 50, center: 100 },
  { height: 200, value: 80, center: 40 },
  { height: 200, value: 95, center: 14 },
  { height: 200, value: 100, center: 14 },
  { height: 16, value: 0, center: 8 },
  { height: 16, value: 100, center: 8 },
  { height: 0, value: 100, center: 0 },
  { height: 200, value: 5, center: 186, fixed: true },
  { height: 200, value: 0, center: 176, compact: true },
  { height: 200, value: 100, center: 24, compact: true },
  { height: 200, value: 80, center: 40, compact: true },
])(
  'Android vertical $height dp rail keeps the thumb centered on its target at $value (compact $compact, fixed $fixed)',
  ({ height, value, center, compact = false, fixed = false }) => {
    const side = compact ? 20 : 28
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider
          testID="rail"
          orientation="vertical"
          value={[value]}
          min={fixed ? value : 0}
          max={fixed ? value : 100}
        >
          <Slider.Thumb
            testID="mark"
            size={16}
            circular
            width={side}
            height={side}
            {...(compact && nativeControlTarget.host)}
          />
        </Slider>
      </ThestralUIProvider>,
      {
        createNodeMock: () => ({
          measure: (done: (...args: number[]) => void) => done(0, 0, 64, height, 0, 0),
        }),
      }
    )
    const host = (id: string) =>
      page.UNSAFE_root.find(
        (node) => typeof node.type === 'string' && node.props.testID === id
      )
    const target = host('mark')
    const mark = compact
      ? target.find(
          (node) => typeof node.type === 'string' && node.props.accessible === false
        )
      : target
    act(() => {
      host('rail').props.onLayout({ nativeEvent: { layout: { width: 64, height } } })
      mark.props.onLayout({
        currentTarget: {},
        nativeEvent: { layout: { x: 0, y: compact ? 14 : 0, width: side, height: side } },
      })
    })
    const style = Object.assign({}, ...[host('mark').props.style].flat(Infinity))
    const translation =
      style.transform.find((entry: { translateY?: number }) => entry.translateY != null)
        ?.translateY ?? 0
    const targetHeight = Math.max(side, style.minHeight ?? 0)
    const lower =
      height * (1 - parseFloat(style.bottom) / 100) -
      (style.marginBottom ?? 0) +
      translation
    expect(lower - targetHeight / 2).toBeCloseTo(center)
    if (compact) {
      expect(targetHeight).toBe(48)
      expect(style.marginBottom).toBe(-14)
      expect(style.alignItems).toBe('center')
      expect(style.justifyContent).toBe('center')
    }
  }
)

test('Android track edits and crossings respect a locked range endpoint', () => {
  const { change, finish, send, update, host } = rangeGesture()
  update(true)
  send('onResponderGrant', 30)
  send('onResponderMove', 40)
  send('onResponderRelease', 40, 1, 0)
  expect(change).not.toHaveBeenCalled()
  expect(finish).not.toHaveBeenCalled()
  send('onResponderGrant', 70)
  send('onResponderMove', 10)
  expect(change).not.toHaveBeenCalled()
  send('onResponderMove', 80)
  send('onResponderRelease', 80, 1, 0)
  expect(change.mock.calls).toEqual([[[2, 8]]])
  expect(finish).toHaveBeenCalledOnce()
  act(() =>
    host('high').onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } })
  )
  expect(change).toHaveBeenLastCalledWith([2, 6])
  update(false)
  send('onResponderGrant', 30)
  expect(change).toHaveBeenLastCalledWith([3, 7])
})

test.each([
  'thumb',
  'range',
  'terminate',
  'second touch',
  'pointer change',
  'move',
] as const)(
  'Android cancels a range drag after interruption by %s and accepts the next gesture',
  (reason) => {
    const { change, finish, send, update } = rangeGesture()
    send('onResponderGrant', 20)
    send('onResponderMove', 30)
    expect(change.mock.calls).toEqual([[[3, 7]]])
    if (reason === 'thumb' || reason === 'range') {
      update(reason === 'thumb', reason === 'range')
      update(false)
    } else if (reason === 'terminate') {
      send('onResponderTerminate', 40)
    } else if (reason === 'second touch') {
      send('onResponderStart', 90, 2, 2)
    } else if (reason === 'pointer change') {
      send('onResponderMove', 90, 2)
    } else {
      send('onResponderMove', 90, 1, 2)
    }
    send('onResponderMove', 50)
    send('onResponderRelease', 50, 1, 0)
    expect(change.mock.calls).toEqual([[[3, 7]]])
    expect(finish).not.toHaveBeenCalled()
    send('onResponderGrant', 80, 3)
    send('onResponderRelease', 80, 3, 0)
    expect(change.mock.calls).toEqual([[[3, 7]], [[2, 8]]])
    expect(finish).toHaveBeenCalledOnce()
  }
)

test('a reader adjustment cannot reassign a pointer or resume a locked drag', () => {
  const { change, finish, send, update, host } = rangeGesture()
  const adjustHigh = () =>
    act(() =>
      host('high').onAccessibilityAction({ nativeEvent: { actionName: 'increment' } })
    )
  update(true)
  send('onResponderGrant', 20)
  adjustHigh()
  send('onResponderMove', 30)
  send('onResponderRelease', 30, 1, 0)
  expect(change.mock.calls).toEqual([[[2, 8]]])
  expect(finish).not.toHaveBeenCalled()
  update(false)
  send('onResponderGrant', 20)
  adjustHigh()
  send('onResponderMove', 40)
  expect(change).toHaveBeenLastCalledWith([4, 7])
})

test('Android uses one physical axis for RTL slider thumbs, fill and touch positions', () => {
  const scene = (dir: 'ltr' | 'rtl') => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider dir={dir} min={0} max={10} value={[2, 7]}>
        <Slider.Track>
          <Slider.TrackActive testID="active" />
        </Slider.Track>
        <Slider.Thumb index={0} testID="low" size={28} />
        <Slider.Thumb index={1} testID="high" size={28} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene('ltr'))
  const style = (id: string) =>
    page.UNSAFE_root.find((n) => typeof n.type === 'string' && n.props.testID === id)
      .props.style
  const offset = (id: string) =>
    style(id).transform.find((entry: { translateX?: number }) => entry.translateX != null)
      .translateX
  const low = offset('low')
  const high = offset('high')
  expect(low).toBeLessThan(0)
  expect(high).toBeLessThan(0)
  page.rerender(scene('rtl'))
  const axis = page.UNSAFE_root.find(
    (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
  )
  expect.soft(axis.props.style.direction).toBe('ltr')
  expect(style('active').right).toBe('20%')
  expect(parseFloat(style('active').left)).toBeCloseTo(30)
  expect(style('low').right).toBe('20%')
  expect(style('high').right).toBe('70%')
  expect.soft(offset('low')).toBeCloseTo(-low)
  expect.soft(offset('high')).toBeCloseTo(-high)
})

test.each([
  [0, 186, -1],
  [10, 14, 1],
])(
  'a small move from the inset vertical thumb at %i preserves its tick',
  (value, center, delta) => {
    const change = vi.fn()
    const finish = vi.fn()
    const mark = {}
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider
          testID="rail"
          orientation="vertical"
          min={0}
          max={10}
          defaultValue={[value]}
          onValueChange={change}
          onSlideEnd={finish}
        >
          <Slider.Thumb testID="knob" width={28} height={28} />
        </Slider>
      </ThestralUIProvider>,
      {
        createNodeMock: ({ props }) =>
          (props as { testID?: string }).testID === 'knob'
            ? mark
            : {
                measure: (done: (...args: number[]) => void) =>
                  done(0, 0, 64, 200, 0, 50),
              },
      }
    )
    const rail = page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'rail'
    )
    act(() =>
      rail.props.onLayout({ nativeEvent: { layout: { width: 64, height: 200 } } })
    )
    const send = (phase: string, distance: number) => {
      const target = page.UNSAFE_root.find(
        (node) =>
          typeof node.type === 'string' && node.props.onMoveShouldSetResponderCapture
      )
      act(() =>
        target.props[phase]({
          target: mark,
          nativeEvent: { locationY: 14 + distance, pageY: 50 + center + distance },
          stopPropagation() {},
        })
      )
    }
    send('onResponderGrant', 0)
    send('onResponderMove', delta)
    const opposite = delta > 0 ? 200 : 0
    expect(change).not.toHaveBeenCalled()
    send('onResponderRelease', delta)
    expect(change).not.toHaveBeenCalled()
    expect(finish.mock.calls[0][1]).toBeCloseTo(value - delta / 20)
    // The physical sweep from the inset center is 186 dp, not 200 dp.
    send('onResponderGrant', 0)
    send('onResponderMove', opposite - center)
    expect(change).toHaveBeenLastCalledWith([10 - value])
    send('onResponderMove', 0)
    send('onResponderRelease', 0)
    expect(change).toHaveBeenLastCalledWith([value])
    expect(finish.mock.calls[1][1]).toBeCloseTo(value)
    change.mockClear()
    send('onResponderGrant', 0)
    send('onResponderMove', delta * 20)
    send('onResponderRelease', delta * 20)
    expect(change.mock.calls).toEqual([[[value - delta]]])
    // From one step inside the endpoint, the old contact is still on the mark.
    // Grabbing it off center must still leave the opposite edge reachable.
    send('onResponderGrant', 0)
    const far = delta > 0 ? 200 : 0
    send('onResponderMove', far - center)
    send('onResponderRelease', far - center)
    expect(change).toHaveBeenLastCalledWith([10 - value])
    expect(finish.mock.calls.at(-1)?.[1]).toBeCloseTo(10 - value)
  }
)

test.each([
  { dir: 'ltr', value: 0, expected: 14 },
  { dir: 'ltr', value: 10, expected: 186 },
  { dir: 'rtl', value: 0, expected: 186 },
  { dir: 'rtl', value: 10, expected: 14 },
  { dir: 'ltr', value: 0, expected: 24, compact: true },
  { dir: 'rtl', value: 0, expected: 176, compact: true },
  { dir: 'ltr', value: 10, expected: 176, compact: true },
  { dir: 'rtl', value: 10, expected: 24, compact: true },
  { dir: 'ltr', value: 5, expected: 100 },
  { dir: 'rtl', value: 5, expected: 100 },
  { dir: 'ltr', value: 0, expected: 8, width: 16 },
] as const)(
  'Android horizontal $dir slider centers the entire target at $value (compact $compact, width $width)',
  ({
    dir,
    value,
    expected,
    compact = false,
    width = 200,
  }: {
    dir: 'ltr' | 'rtl'
    value: number
    expected: number
    compact?: boolean
    width?: number
  }) => {
    const side = compact ? 20 : 28
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider testID="rail" dir={dir} min={0} max={10} value={[value]}>
          <Slider.Thumb
            testID="mark"
            width={side}
            height={20}
            {...(compact && nativeControlTarget.host)}
          />
        </Slider>
      </ThestralUIProvider>,
      {
        createNodeMock: () => ({
          measure: (done: (...args: number[]) => void) => done(0, 0, width, 56, 0, 0),
        }),
      }
    )
    const host = (id: string) =>
      page.UNSAFE_root.find((n) => typeof n.type === 'string' && n.props.testID === id)
    const target = host('mark')
    const mark = compact
      ? target.find((n) => typeof n.type === 'string' && n.props.accessible === false)
      : target
    act(() => {
      host('rail').props.onLayout({ nativeEvent: { layout: { width, height: 56 } } })
      mark.props.onLayout({
        currentTarget: {},
        nativeEvent: {
          layout: { x: compact ? 14 : 0, y: compact ? 14 : 0, width: side, height: 20 },
        },
      })
    })
    const style = Object.assign({}, ...[host('mark').props.style].flat(Infinity))
    const translate = (axis: string) =>
      style.transform.find((item: Record<string, number>) => item[axis] != null)?.[
        axis
      ] ?? 0
    const halfWidth = Math.max(side, style.minWidth ?? 0) / 2
    const center =
      dir === 'ltr'
        ? (parseFloat(style.left) * width) / 100 +
          (style.marginLeft ?? style.marginStart ?? 0) +
          halfWidth
        : width -
          (parseFloat(style.right) * width) / 100 -
          (style.marginRight ?? style.marginEnd ?? 0) -
          halfWidth
    expect.soft(center + translate('translateX')).toBeCloseTo(expected)
    expect
      .soft(
        translate('translateY') +
          (style.marginTop ?? 0) +
          Math.max(20, style.minHeight ?? 0) / 2
      )
      .toBeCloseTo(0)
  }
)

function responsiveRail(orientation: 'horizontal' | 'vertical') {
  let size = 200
  let offset = 0
  const change = vi.fn()
  const finish = vi.fn()
  const move = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider
        testID="responsive"
        orientation={orientation}
        defaultValue={[5]}
        max={10}
        onValueChange={change}
        onSlideMove={move}
        onSlideEnd={finish}
      >
        <Slider.Thumb testID="level" />
      </Slider>
    </ThestralUIProvider>,
    {
      createNodeMock: () => ({
        measure: (done: (...args: number[]) => void) =>
          done(0, 0, size, size, offset, offset),
      }),
    }
  )
  const measure = (next: number, origin = 0) => {
    size = next
    offset = origin
    const rail = page.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'responsive'
    )
    act(() =>
      rail.props.onLayout({ nativeEvent: { layout: { width: size, height: size } } })
    )
  }
  const send = (name: string, position: number) => {
    const responder = page.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
    )
    act(() =>
      responder.props[name]({
        nativeEvent: {
          identifier: 1,
          pageX: position,
          pageY: position,
          locationX: position - offset,
          locationY: position - offset,
        },
        stopPropagation() {},
      })
    )
  }
  measure(size)
  return { send, measure, change, finish, move }
}

test.each(['horizontal', 'vertical'] as const)(
  'resizing or moving a %s rail retires the active contact',
  (orientation) => {
    const { send, measure, change, finish, move } = responsiveRail(orientation)
    for (const [size, offset] of [
      [120, 0],
      [200, 35],
      [0, 0],
    ]) {
      send('onResponderGrant', 100)
      measure(size, offset)
      measure(200)
      send('onResponderMove', 120)
      send('onResponderRelease', 120)
    }
    expect.soft(change).not.toHaveBeenCalled()
    expect.soft(move).not.toHaveBeenCalled()
    expect.soft(finish).not.toHaveBeenCalled()
    send('onResponderGrant', 100)
    measure(200)
    send('onResponderMove', 140)
    send('onResponderRelease', 140)
    expect(change).toHaveBeenLastCalledWith([orientation === 'horizontal' ? 7 : 3])
    expect(finish).toHaveBeenCalledOnce()
  }
)

test.each(['horizontal', 'vertical'] as const)(
  'dragging past either %s edge never reports an out-of-range value',
  (orientation) => {
    const { send, change, finish, move } = responsiveRail(orientation)
    for (const edge of [-60, 260]) {
      send('onResponderGrant', 100)
      send('onResponderMove', edge)
      send('onResponderRelease', edge)
      const increasing = orientation === 'horizontal' ? edge > 0 : edge < 0
      const expected = increasing ? 10 : 0
      expect(change).toHaveBeenLastCalledWith([expected])
      expect.soft(move).toHaveBeenLastCalledWith(expect.anything(), expected)
      expect.soft(finish).toHaveBeenLastCalledWith(expect.anything(), expected)
    }
  }
)

test('a contact started on a collapsed rail cannot edit its expanded replacement', () => {
  const { send, measure, change, finish } = responsiveRail('horizontal')
  measure(0)
  send('onResponderGrant', 0)
  measure(200)
  send('onResponderMove', 40)
  send('onResponderRelease', 40)
  expect(change).not.toHaveBeenCalled()
  expect(finish).not.toHaveBeenCalled()
  send('onResponderGrant', 80)
  send('onResponderRelease', 80)
  expect(change.mock.calls).toEqual([[[4]]])
  expect(finish).toHaveBeenCalledOnce()
})

test.each([
  { min: 0, max: 10, step: 3, last: 9, previous: 6 },
  { min: 0, max: 10, step: 6, last: 6, previous: 0 },
  { min: 0.25, max: 1.6, step: 0.5, last: 1.25, previous: 0.75 },
  { min: 0, max: 0.3, step: 0.1, last: 0.3, previous: 0.2 },
  { min: -1.2, max: 0.1, step: 0.5, last: -0.2, previous: -0.7 },
  { min: 0, max: 1.6e-10, step: 1e-10, last: 1e-10, previous: 0 },
])(
  'Android step $step ends on the last legal tick in [$min, $max] for touch and reader input',
  ({ min, max, step, last, previous }) => {
    const change = vi.fn()
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider
          testID="grid"
          min={min}
          max={max}
          step={step}
          defaultValue={[previous]}
          onValueChange={change}
        >
          <Slider.Thumb testID="tick" />
        </Slider>
      </ThestralUIProvider>,
      {
        createNodeMock: () => ({
          measure: (done: (...args: number[]) => void) => done(0, 0, 200, 56, 0, 0),
        }),
      }
    )
    const host = (id: string) =>
      page.UNSAFE_root.find((n) => typeof n.type === 'string' && n.props.testID === id)
    act(() =>
      host('grid').props.onLayout({ nativeEvent: { layout: { width: 200, height: 56 } } })
    )
    const responder = page.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
    )
    act(() =>
      responder.props.onResponderGrant({ nativeEvent: { pageX: 200, locationX: 200 } })
    )
    act(() =>
      responder.props.onResponderRelease({ nativeEvent: { pageX: 200, locationX: 200 } })
    )
    expect.soft(change.mock.calls).toEqual([[[last]]])
    const adjust = (actionName: string) =>
      act(() => host('tick').props.onAccessibilityAction({ nativeEvent: { actionName } }))
    adjust('increment')
    adjust('increment')
    adjust('decrement')
    expect(change.mock.calls).toEqual([[[last]], [[previous]]])
  }
)

test('a range shorter than one Android step yields the gesture and offers no adjustment', () => {
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider min={0} max={10} step={12} defaultValue={[0]} onValueChange={change}>
        <Slider.Thumb testID="tick" />
      </Slider>
    </ThestralUIProvider>
  )
  const mark = page.UNSAFE_root.find(
    (n) => typeof n.type === 'string' && n.props.testID === 'tick'
  )
  const rail = page.UNSAFE_root.find(
    (n) => typeof n.type === 'string' && n.props.onMoveShouldSetResponderCapture
  )
  expect.soft(rail.props.onStartShouldSetResponder()).toBe(false)
  expect.soft(mark.props.accessibilityActions).toEqual([])
  act(() =>
    mark.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } })
  )
  expect(change).not.toHaveBeenCalled()
})

test.each([
  { value: 10, previous: 9, next: undefined },
  { value: 9.5, previous: 9, next: undefined },
  { value: 7, previous: 6, next: 9 },
  { value: 8, previous: 6, next: 9 },
])(
  'Android adjustments respect the requested direction from a saved value of $value',
  ({ value, previous, next }) => {
    const change = vi.fn()
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider min={0} max={10} step={3} value={[value]} onValueChange={change}>
          <Slider.Thumb testID="saved" />
        </Slider>
      </ThestralUIProvider>
    )
    const adjust = (actionName: string) =>
      act(() =>
        page.UNSAFE_root.find(
          (n) => typeof n.type === 'string' && n.props.testID === 'saved'
        ).props.onAccessibilityAction({ nativeEvent: { actionName } })
      )
    adjust('increment')
    expect.soft(change.mock.calls).toEqual(next === undefined ? [] : [[[next]]])
    change.mockClear()
    adjust('decrement')
    expect(change.mock.calls).toEqual([[[previous]]])
  }
)

test('a press on Android thumb content starts a thumb drag without jumping', () => {
  const start = vi.fn()
  const change = vi.fn()
  const host = {
    measure: (done: (...args: number[]) => void) => done(0, 0, 100, 44, 0, 0),
  }
  const thumb = {}
  const mark = { parentNode: thumb }
  const page = render(
    <ThestralUIProvider config={config}>
      <Slider
        testID="rail"
        defaultValue={[40]}
        onSlideStart={start}
        onValueChange={change}
      >
        <Slider.Thumb testID="thumb">
          <View testID="mark" />
        </Slider.Thumb>
      </Slider>
    </ThestralUIProvider>,
    {
      createNodeMock: ({ props }) => {
        const { testID } = props as { testID?: string }
        return testID === 'thumb' ? thumb : testID === 'mark' ? mark : host
      },
    }
  )
  act(() =>
    page
      .getByTestId('rail')
      .props.onLayout({ nativeEvent: { layout: { width: 100, height: 44 } } })
  )
  const responder = page.UNSAFE_root.find(
    (node) => typeof node.type === 'string' && node.props.onMoveShouldSetResponderCapture
  )
  act(() =>
    responder.props.onResponderGrant({
      target: mark,
      nativeEvent: { identifier: 1, pageX: 44, locationX: 4 },
    })
  )
  expect(start).toHaveBeenCalledWith(expect.anything(), 40, 'thumb')
  expect(change).not.toHaveBeenCalled()
})
