import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { fireEvent, render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { StyleSheet } from 'react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
function host(child: React.ReactNode) {
  const screen = render(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>)
  return () => screen.root.findAllByProps({ testID: 'owner' }).at(-1)!
}
test('a hold-only button can be activated without a timed touch', () => {
  const activate = vi.fn()
  const read = host(<View onLongPress={activate} testID="owner" />)
  expect(read().props.accessibilityRole).toBe('button')
  read().props.onClick({ nativeEvent: {}, target: 1, currentTarget: 1 })
  expect(activate).toHaveBeenCalledOnce()
})
test.each(['press', 'tab'] as const)(
  'a %s container leaves its child controls reachable',
  (mode) => {
    const read = host(
      <View
        testID="owner"
        {...(mode === 'press' ? { onPress: vi.fn() } : { tabIndex: 0 })}
      >
        <View onPress={vi.fn()} aria-label="child" />
      </View>
    )
    expect(read().props.accessible).not.toBe(true)
  }
)
test('a named image is exposed without a press handler', () => {
  const read = host(<View testID="owner" role="img" aria-label="Status" />)
  expect(read().props.accessible).toBe(true)
})
test('a hidden query gate waits for a positive frame before enabling input', () => {
  const read = host(
    <View testID="owner" container untilMeasured="hide" onPress={vi.fn()} />
  )
  const layout = (width: number) =>
    fireEvent(read(), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width, height: 30 } },
    })
  expect(
    read().props.pointerEvents ?? StyleSheet.flatten(read().props.style)?.pointerEvents
  ).toBe('none')
  layout(0)
  expect(StyleSheet.flatten(read().props.style).opacity).toBe(0)
  layout(30)
  expect(StyleSheet.flatten(read().props.style)?.opacity).not.toBe(0)
})

test.each(['row', 'column'] as const)(
  'adjacent %s controls cannot claim one another’s center',
  (direction) => {
    const screen = render(
      <ThestralUIProvider config={config}>
        <View flexDirection={direction}>
          <View width={16} height={16} onPress={vi.fn()} testID="one" />
          <View width={16} height={16} testID="two" onPress={vi.fn()} />
        </View>
      </ThestralUIProvider>
    )
    const hit = (id: string) => screen.getByTestId(id).props.hitSlop
    expect(hit('one')[direction === 'row' ? 'right' : 'bottom']).toBeLessThan(8)
    expect(hit('two')[direction === 'row' ? 'left' : 'top']).toBeLessThan(8)
    expect(hit('one')[direction === 'row' ? 'top' : 'left']).toBeGreaterThan(0)
  }
)
