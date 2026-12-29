import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Progress } from '@thestralui/ui/components/feedback/progress/index'
import { render, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('drawn indeterminate progress is marked busy and displays a visible band', () => {
  const page = mount(
    <Progress testID="track" value={null}>
      <Progress.Indicator testID="band" />
    </Progress>
  )
  const track = page.getByTestId('track')
  act(() => track.props.onLayout({ nativeEvent: { layout: { width: 180 } } }))
  expect(track.props.accessibilityState?.busy ?? track.props['aria-busy']).toBe(true)
  const style = Object.assign(
    {},
    ...[page.getByTestId('band').props.style].flat(Infinity)
  )
  expect(style.width).not.toBe('200%')
})

function drawn(value: number, padded = false) {
  const view = mount(
    <Progress
      testID="track"
      value={value}
      paddingHorizontal={padded ? 8 : 0}
      borderWidth={padded ? 2 : 0}
    >
      <Progress.Indicator testID="band" transition="quick" />
    </Progress>
  )
  const track = view.getByTestId('track')
  const fill = () => view.getByTestId('band')
  const layout = (width: number) => {
    act(() => track.props.onLayout({ nativeEvent: { layout: { width } } }))
    let clip = fill().parent
    while (clip && typeof clip.type !== 'string') clip = clip.parent
    if (clip && clip !== track)
      act(() =>
        clip?.props.onLayout({
          nativeEvent: { layout: { width: width - (padded ? 20 : 0) } },
        })
      )
  }
  const distance = () =>
    Object.assign({}, ...[fill().props.style].flat(Infinity)).transform
  return { view, layout, distance }
}

test('padded tracks measure the clipped content box rather than the outer border', () => {
  const meter = drawn(100, true)
  meter.layout(120)
  expect(meter.distance()).toContainEqual({ translateX: -100 })
})

test.each([0, 100])(
  'fractional track widths preserve the exact %d percent endpoint',
  (value) => {
    const meter = drawn(value)
    meter.layout(100.375)
    expect(meter.distance()).toContainEqual({ translateX: -100.375 * (2 - value / 100) })
  }
)

test('resizing a track updates the transform without a slide transition', () => {
  const meter = drawn(25)
  meter.layout(100)
  meter.layout(200)
  expect(meter.distance()).toContainEqual({ translateX: -350 })
  const indicator = meter.view.UNSAFE_root.find(
    (node) => node.props.testID === 'band' && node.props['data-state'] === 'loading'
  )
  expect(indicator.props.transition).toBeNull()
})

test('unstyled tracks cap vertical growth at their own height when filling a row', () => {
  const view = mount(<Progress testID="track" height={21.5} value={40} />)
  const track = Object.assign(
    {},
    ...[view.getByTestId('track').props.style].flat(Infinity)
  )
  expect(track).toMatchObject({ height: 21.5, maxHeight: 21.5, flexGrow: 1 })
})

test('unstyled progress reads the final dimensions from nested native styles', () => {
  const view = mount(
    <Progress
      testID="track"
      value={50}
      style={[{ height: 10 }, [{ height: 23, width: 120 }]]}
    />
  )
  const track = Object.assign(
    {},
    ...[view.getByTestId('track').props.style].flat(Infinity)
  )
  expect(track).toMatchObject({ height: 23, maxHeight: 23, width: 120, flexGrow: 0 })
})
