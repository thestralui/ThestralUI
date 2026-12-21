import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { act, render } from '@testing-library/react-native'
import { Anchor, YStack } from 'thestralui'
import { Linking } from 'react-native'
import { afterAll, expect, test, vi } from 'vitest'
import { ControlSymbol } from '../../core/helpers-thestralui/src/ControlSymbol.native'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: require('react-native').Platform,
  Linking: { openURL: vi.fn() },
}))

const sheet = require('react-native').StyleSheet
const flatten = sheet.flatten
sheet.flatten = require('react-native-web/dist/cjs/exports/StyleSheet').flatten
afterAll(() => {
  sheet.flatten = flatten
})

const config = createThestralUI(defaultConfig)

test('Android checkmarks and physical chevrons keep their stroke edge in an Arabic row', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <YStack direction="rtl">
        <ControlSymbol name="check" />
        <ControlSymbol name="left" />
        <ControlSymbol name="down" />
      </YStack>
    </ThestralUIProvider>
  )
  for (const name of ['check', 'left', 'down']) {
    const symbol = page.getByTestId('symbol-' + name, { includeHiddenElements: true })
    const stroke = symbol.find(
      (node) => typeof node.type === 'string' && node.props.style?.borderRightWidth > 0
    )
    expect(stroke.props.style.direction).toBe('ltr')
  }
})

test('the Android reader opens a telephone link once and leaves other actions intact', () => {
  const press = vi.fn()
  const copy = vi.fn()
  const link = (disabled: boolean) => (
    <ThestralUIProvider config={config}>
      <Anchor
        testID="phone"
        href="tel:+12025550100"
        onPress={press}
        disabled={disabled}
        accessibilityActions={[{ name: 'copy' }]}
        onAccessibilityAction={copy}
      >
        +12025550100
      </Anchor>
    </ThestralUIProvider>
  )
  const page = render(link(false))
  const phone = () => page.getByTestId('phone').props
  expect(phone().accessibilityActions).toContainEqual({ name: 'activate' })
  const event = (actionName: string) => ({ nativeEvent: { actionName } })
  act(() => phone().onAccessibilityAction(event('copy')))
  expect(copy).toHaveBeenCalledWith(event('copy'))
  expect(Linking.openURL).not.toHaveBeenCalled()
  act(() => phone().onAccessibilityAction(event('activate')))
  expect(press).toHaveBeenCalledOnce()
  expect(Linking.openURL).toHaveBeenCalledExactlyOnceWith('tel:+12025550100')
  page.rerender(link(true))
  expect(phone().accessibilityActions).toEqual([{ name: 'copy' }])
})

test.each([14, 32])(
  'Android centers each vertical chevron inside a %d dp slot',
  (size) => {
    const page = render(
      <ThestralUIProvider config={config}>
        <YStack direction="rtl">
          <ControlSymbol name="down" size={size} />
          <ControlSymbol name="up" size={size} />
        </YStack>
      </ThestralUIProvider>
    )
    for (const name of ['up', 'down']) {
      const symbol = page.getByTestId('symbol-' + name, { includeHiddenElements: true })
      expect(symbol.props.style).toMatchObject({ width: size, height: size })
      const edge = symbol.find(
        (node) => typeof node.type === 'string' && node.props.style?.borderRightWidth > 0
      ).props.style
      const direction = name === 'down' ? 1 : -1
      const tip = (edge.top ?? 0) + (direction * edge.width) / Math.SQRT2
      const end = (edge.top ?? 0) - (direction * edge.borderRightWidth) / Math.SQRT2
      expect((tip + end) / 2).toBeCloseTo(0, 4)
    }
  }
)
