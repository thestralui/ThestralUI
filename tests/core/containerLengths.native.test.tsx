import { fireEvent, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Text, ThestralUIProvider, View } from 'thestralui/styling'
import { expect, test } from 'vitest'
import { resolveNativeUnits } from '../../packages/platforms/native/src/styling/resolveNativeUnits'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
function scene(name: string, width?: '50%') {
  return (
    <ThestralUIProvider config={config}>
      <View container={name} width={width} testID="outer">
        <View testID="leaf" width="50cqw" />
        <View container testID="inner" width="25cqw" />
      </View>
    </ThestralUIProvider>
  )
}
function setup(width?: '50%') {
  const screen = render(scene('cards', width))
  const host = (id: string) => screen.root.findAllByProps({ testID: id }).at(-1)!
  const size = (id: string) =>
    Object.assign({}, ...[host(id).props.style].flat(Infinity)).width
  const layout = (w: number) =>
    fireEvent(host('outer'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: w, height: 50 } },
    })
  return { size, layout, screen }
}
test('an unmeasured percentage-sized parent seeds a finite query length', () => {
  const { size } = setup('50%')
  expect(Number.isFinite(size('leaf'))).toBe(true)
})
const state = (width: number, height: number) => ({
  flatGroupContext: { '@': { state: { layout: { width, height } } } },
})
test('measured zero axes stay zero', () => {
  expect(resolveNativeUnits('width', '100cqi', state(0, 0))).toBe(0)
  expect(resolveNativeUnits('height', '100cqb', state(0, 0))).toBe(0)
})
test('renaming a container retains its last measured dimensions', () => {
  const { size, layout, screen } = setup()
  layout(1040)
  expect(size('leaf')).toBe(520)
  screen.rerender(scene('tiles'))
  expect(size('leaf')).toBe(520)
})
test('a nested query container subscribes to its parent for its own width', () => {
  const { size, layout } = setup()
  layout(1040)
  expect(size('inner')).toBe(260)
  layout(608)
  expect(size('inner')).toBe(152)
})
test('calc percentages resolve against the corresponding measured dimension', () => {
  expect(resolveNativeUnits('width', 'calc(50% - 12px)', state(240, 160))).toBe(108)
  expect(resolveNativeUnits('height', 'calc(100% - 8px)', state(240, 160))).toBe(152)
  expect(resolveNativeUnits('width', '50%', state(240, 160))).toBe('50%')
})
test('nested calc operands retain grouping and precedence', () => {
  expect(
    resolveNativeUnits('width', 'calc(2 * calc(40px + 8px) + 3px)', state(240, 160))
  ).toBe(99)
})
test('height-only resizes update query lengths', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <View container testID="panel">
        <View testID="card" height="50cqh" />
        <Text testID="caption" fontSize="20cqh">
          Caption
        </Text>
        <Text testID="leading" lineHeight="25cqb">
          Line
        </Text>
      </View>
    </ThestralUIProvider>
  )
  const host = (id: string) => screen.root.findAllByProps({ testID: id }).at(-1)!
  for (const height of [80, 160]) {
    fireEvent(host('panel'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 240, height } },
    })
    expect(Object.assign({}, ...[host('card').props.style].flat(Infinity)).height).toBe(
      height / 2
    )
    expect(
      Object.assign({}, ...[host('caption').props.style].flat(Infinity)).fontSize
    ).toBe(height / 5)
    expect(
      Object.assign({}, ...[host('leading').props.style].flat(Infinity)).lineHeight
    ).toBe(height / 4)
  }
})
test('query lengths use the content box after padding and borders', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <View container testID="panel" paddingHorizontal={12} borderWidth={2}>
        <View testID="card" width="100cqi" />
      </View>
    </ThestralUIProvider>
  )
  const host = (id: string) => screen.root.findAllByProps({ testID: id }).at(-1)!
  fireEvent(host('panel'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 240, height: 80 } },
  })
  expect(Object.assign({}, ...[host('card').props.style].flat(Infinity)).width).toBe(212)
})
