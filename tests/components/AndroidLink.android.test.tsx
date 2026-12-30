import { defaultConfig } from 'thestralui/presets/v6'
import {
  createThestralUI,
  getNativeCapabilities,
  ThestralUIProvider,
} from 'thestralui/styling'
import { act, fireEvent, render } from '@testing-library/react-native'
import { Anchor, YStack } from 'thestralui'
import { Linking } from 'react-native'
import { afterAll, expect, test, vi } from 'vitest'
import { ControlSymbol } from '@thestralui/ui/components/media/icon/control-symbol.native'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: require('react-native').Platform,
  Linking: { openURL: vi.fn().mockResolvedValue(undefined) },
}))

const sheet = require('react-native').StyleSheet
const flatten = sheet.flatten
sheet.flatten = require('react-native-web/dist/cjs/exports/StyleSheet').flatten
afterAll(() => {
  sheet.flatten = flatten
})

const config = createThestralUI(defaultConfig)

test('Android preserves physical Material symbol directions in an Arabic row', () => {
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
    expect(symbol.type).toBe('MaterialSymbolView')
    expect(symbol.props.symbolName).toBe(
      name === 'check' ? 'checkmark' : 'chevron.' + name
    )
    expect(symbol.props.style).toMatchObject({ width: 16, height: 16 })
    expect(symbol.findAll((node) => node.props.style?.borderRightWidth > 0)).toHaveLength(
      0
    )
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
  expect(sheet.flatten(phone().style)).toMatchObject({
    minHeight: 48,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 14,
    textDecorationLine: 'underline',
  })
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
  'Android uses a Material vertical chevron in a %d dp slot',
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
      expect(symbol.type).toBe('MaterialSymbolView')
      expect(symbol.props.symbolName).toBe('chevron.' + name)
      expect(symbol.props.pointSize).toBe(size)
      expect(
        symbol.findAll((node) => node.props.style?.borderRightWidth > 0)
      ).toHaveLength(0)
    }
  }
)

test('a plain Material link exposes one accessible press target and opens once', () => {
  const controls = getNativeCapabilities().modules.ThestralMaterialControls
  const previous = controls.plainLabels
  controls.plainLabels = true
  vi.mocked(Linking.openURL).mockClear()
  try {
    const page = render(
      <ThestralUIProvider config={config}>
        <Anchor testID="guide" href="https://example.org/guide">
          Guide
        </Anchor>
      </ThestralUIProvider>
    )
    const link = page.getByTestId('guide')
    expect(link.props.accessibilityLabel).toBe('Guide')
    expect(
      link.findByType('MaterialLabelView' as never).props.configuration
    ).toMatchObject({
      typography: 'link',
      accessible: false,
      text: 'Guide',
    })
    fireEvent.press(link)
    expect(Linking.openURL).toHaveBeenCalledExactlyOnceWith('https://example.org/guide')
    page.unmount()
  } finally {
    controls.plainLabels = previous
    vi.mocked(Linking.openURL).mockClear()
  }
})

test('a pass-through link exposes no Android activation action', () => {
  const press = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <Anchor testID="inert" href="https://example.org" passThrough onPress={press}>
        Guide
      </Anchor>
    </ThestralUIProvider>
  )
  expect(page.getByText('Guide')).toBeTruthy()
  const hosts = page.UNSAFE_root.findAll((node) => typeof node.type === 'string')
  expect(hosts.length).toBeGreaterThan(0)
  for (const host of hosts) {
    expect(host.props.accessibilityActions ?? []).not.toContainEqual({ name: 'activate' })
    expect(host.props.onAccessibilityAction).toBeUndefined()
    expect(host.props.onResponderGrant).toBeUndefined()
  }
})

test('a false ARIA string keeps Android reader activation available', () => {
  const press = vi.fn()
  const scene = (disabled: 'true' | 'false') => {
    const attributes: Record<string, string> = { 'aria-disabled': disabled }
    return (
      <ThestralUIProvider config={config}>
        <Anchor testID="reader" onPress={press} {...attributes}>
          Details
        </Anchor>
      </ThestralUIProvider>
    )
  }
  const page = render(scene('false'))
  const host = () => page.getByTestId('reader').props
  expect(host().accessibilityActions).toContainEqual({ name: 'activate' })
  expect(host()['aria-disabled'] ?? host().accessibilityState?.disabled).toBe(false)
  act(() => host().onAccessibilityAction({ nativeEvent: { actionName: 'activate' } }))
  expect(press).toHaveBeenCalledOnce()
  page.rerender(scene('true'))
  expect(host().accessibilityActions ?? []).not.toContainEqual({ name: 'activate' })
})
