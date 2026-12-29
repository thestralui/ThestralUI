import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { act, render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/slider.parts'

vi.mock('@thestralui/ui/runtime/environment', async (load) => ({
  ...(await load<typeof import('@thestralui/ui/runtime/environment')>()),
  isIos: true,
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('the native value describes a fractional position and preserves authored units', () => {
  const scene = (units?: string) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider min={0} max={4} step={0.5} value={[2.5]}>
        <Slider.Thumb aria-label="Gain" aria-valuetext={units} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene())
  const thumb = () =>
    page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props['aria-label'] === 'Gain'
    )
  expect(thumb().props['aria-valuetext']).toBe(
    new Intl.NumberFormat(undefined, {
      style: 'percent',
      maximumFractionDigits: 3,
    }).format(0.625)
  )
  page.rerender(scene('2.5 decibels'))
  expect(thumb().props['aria-valuetext']).toBe('2.5 decibels')
})

test.each([
  { min: 5, max: 5, value: [5] },
  { min: 0, max: 10, value: [] },
])(
  'a range with no active span paints an empty native track ($min, $max, $value)',
  (range) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider {...range}>
          <Slider.Track>
            <Slider.TrackActive testID="active-range" />
          </Slider.Track>
          <Slider.Thumb index={0} />
        </Slider>
      </ThestralUIProvider>
    )
    const fill = page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'active-range'
    )
    expect(fill.props.style).toMatchObject({ left: '0%', right: '100%' })
  }
)

test('VoiceOver adjusts the focused range thumb by one step per gesture', () => {
  const change = vi.fn()
  const scene = (disabled = false) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider
        dir="rtl"
        defaultValue={[1, 3]}
        min={0}
        max={4}
        step={0.5}
        minStepsBetweenThumbs={2}
        disabled={disabled}
        onValueChange={change}
      >
        <Slider.Thumb aria-label="Low" index={0} />
        <Slider.Thumb aria-label="High" index={1} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene())
  const high = () =>
    page.UNSAFE_root.find(
      (node) =>
        typeof node.type === 'string' &&
        node.props.accessibilityRole === 'adjustable' &&
        node.props['aria-label'] === 'High'
    )
  const adjust = (actionName: string) =>
    high().props.onAccessibilityAction({ nativeEvent: { actionName } })

  act(() => {
    adjust('decrement')
    adjust('decrement')
  })
  expect(change).toHaveBeenLastCalledWith([1, 2])
  act(() => adjust('decrement'))
  expect(high().props['aria-valuenow']).toBe(2)
  act(() => adjust('increment'))
  expect(change).toHaveBeenLastCalledWith([1, 2.5])
  page.rerender(scene(true))
  change.mockClear()
  act(() => adjust('increment'))
  expect(change).not.toHaveBeenCalled()
  expect(high().props['aria-valuenow']).toBe(2.5)
})

test.each([
  { min: 0.25, max: 3.25, step: 0.5, next: 0.75 },
  { min: 0, max: 0.000001, step: 0.0000001, next: 0.0000001 },
  { min: 0, max: 4e-310, step: 1e-310, next: 1e-310 },
])(
  'one adjustment preserves the origin and step precision ($min, $step)',
  ({ min, max, step, next }) => {
    const change = vi.fn()
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider
          min={min}
          max={max}
          step={step}
          defaultValue={[min]}
          onValueChange={change}
        >
          <Slider.Thumb aria-label="Resolution" />
        </Slider>
      </ThestralUIProvider>
    )
    const thumb = page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props['aria-label'] === 'Resolution'
    )
    act(() =>
      thumb.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } })
    )
    expect(change).toHaveBeenLastCalledWith([next])
  }
)

test('a native slider yields touches to its scroll view while it cannot change', () => {
  const scene = (disabled: boolean, values: number[], max = 10) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider disabled={disabled} min={0} max={max} value={values}>
        <Slider.Thumb aria-label="Volume" />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene(false, [4]))
  const claims = (phase: string) =>
    page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && typeof node.props[phase] === 'function'
    ).props[phase]()
  const phases = [
    'onStartShouldSetResponder',
    'onMoveShouldSetResponder',
    'onMoveShouldSetResponderCapture',
  ]
  for (const phase of phases) expect(claims(phase)).toBe(true)
  for (const state of [scene(true, [4]), scene(false, []), scene(false, [0], 0)]) {
    page.rerender(state)
    for (const phase of phases) expect(claims(phase)).toBe(false)
  }
  page.rerender(scene(false, [6]))
  for (const phase of phases) expect(claims(phase)).toBe(true)
})

test('an empty range removes its native thumb and restores its value after loading', () => {
  const scene = (values: number[]) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider min={0} max={10} value={values}>
        <Slider.Thumb aria-label="Volume" />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene([6]))
  const thumbs = () =>
    page.UNSAFE_root.findAll(
      (node) =>
        typeof node.type === 'string' && node.props.accessibilityRole === 'adjustable'
    )
  expect(thumbs().map((node) => node.props['aria-valuenow'])).toEqual([6])
  page.rerender(scene([]))
  expect(thumbs()).toHaveLength(0)
  page.rerender(scene([4]))
  expect(thumbs().map((node) => node.props['aria-valuenow'])).toEqual([4])
})

test.each([
  { min: 100, max: 200, value: 125, expected: '25%' },
  { min: -40, max: 40, value: 0, expected: '50%' },
  { min: 0, max: 4_000_000_000, value: 3_000_000_000, expected: '75%' },
  { min: 5, max: 5, value: 5, expected: '5' },
])(
  'VoiceOver describes the actual position in $min…$max',
  ({ min, max, value, expected }) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Slider min={min} max={max} value={[value]}>
          <Slider.Thumb aria-label="Volume" />
        </Slider>
      </ThestralUIProvider>
    )
    const thumb = page.UNSAFE_root.find(
      (node) =>
        typeof node.type === 'string' && node.props.accessibilityRole === 'adjustable'
    )
    expect(thumb.props['aria-valuetext']).toBe(expected)
  }
)

test('a thumb formats its fixed and offset values in the declared reader language', () => {
  const scene = (language: string, fixed = false) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Slider min={fixed ? 125 : 100} max={fixed ? 125 : 200} value={[125]}>
        <Slider.Thumb aria-label="Volume" accessibilityLanguage={language} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene('ar-EG'))
  const value = () =>
    page.UNSAFE_root.find(
      (node) =>
        typeof node.type === 'string' && node.props.accessibilityRole === 'adjustable'
    ).props['aria-valuetext']
  expect(value()).toBe(new Intl.NumberFormat('ar-EG', { style: 'percent' }).format(0.25))
  page.rerender(scene('fr-FR'))
  expect(value()).toBe(new Intl.NumberFormat('fr-FR', { style: 'percent' }).format(0.25))
  page.rerender(scene('ar-EG', true))
  expect(value()).toBe(new Intl.NumberFormat('ar-EG').format(125))
  page.rerender(scene('invalid_language'))
  expect(value()).toBe(
    new Intl.NumberFormat(undefined, { style: 'percent' }).format(0.25)
  )
})

test('a disabled iOS thumb remains an accessible, dimmed adjustable', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Slider disabled value={[12]}>
        <Slider.Thumb testID="locked" />
      </Slider>
    </ThestralUIProvider>
  )
  expect(page.getByTestId('locked').props).toMatchObject({
    accessibilityRole: 'adjustable',
    accessible: true,
    'aria-disabled': true,
    'aria-valuenow': 12,
  })
})

test('a drawn slider never emits a partial final interval', () => {
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <Slider min={0} step={3} max={10} defaultValue={[6]} onValueChange={change}>
        <Slider.Thumb testID="step" />
      </Slider>
    </ThestralUIProvider>
  )
  const next = () =>
    act(() =>
      page
        .getByTestId('step')
        .props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } })
    )
  next()
  next()
  expect(change.mock.calls).toEqual([[[9]]])
})

test.each([
  { saved: 10, increment: undefined, decrement: 9 },
  { saved: 7, increment: 9, decrement: 6 },
  { saved: 5, increment: 6, decrement: 3 },
])(
  'VoiceOver moves to the adjacent tick after the step changes at $saved',
  ({ saved, increment, decrement }) => {
    const change = vi.fn()
    const scene = (step: number) => (
      <ThestralUIProvider config={config}>
        <Slider max={10} step={step} value={[saved]} onValueChange={change}>
          <Slider.Thumb testID="limit" />
        </Slider>
      </ThestralUIProvider>
    )
    const page = render(scene(1))
    page.rerender(scene(3))
    const adjust = (actionName: string) =>
      act(() =>
        page
          .getByTestId('limit')
          .props.onAccessibilityAction({ nativeEvent: { actionName } })
      )
    adjust('increment')
    expect.soft(change.mock.calls).toEqual(increment === undefined ? [] : [[[increment]]])
    change.mockClear()
    adjust('decrement')
    expect(change.mock.calls).toEqual([[[decrement]]])
  }
)
