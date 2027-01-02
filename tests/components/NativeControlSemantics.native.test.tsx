import { defaultConfig, tailwindColors } from 'thestralui/presets/v6'
import { CodeInput } from 'thestralui/code-input'
import { CurrencyField, NumberField } from 'thestralui/number-field'
import { PhoneField } from 'thestralui/phone-field'
import { normalizeCSSColor } from '@thestralui/core/color/normalize'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { act, fireEvent, render } from '@testing-library/react-native'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { Activity, type ReactNode } from 'react'
import {
  Button,
  Field,
  Input,
  ListItem,
  ScrollView,
  Sheet,
  SizableText,
  TextArea,
  XStack,
  YStack,
} from 'thestralui'
import { afterAll, expect, test, vi } from 'vitest'
import { paintedStyle } from './nativePaint'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})

const sheet = require('react-native').StyleSheet
const flatten = sheet.flatten
sheet.flatten = require('react-native-web/dist/cjs/exports/StyleSheet').flatten
afterAll(() => {
  sheet.flatten = flatten
})

const config = createThestralUI(defaultConfig)
function wrapper({ children }: { children: ReactNode }) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>
  )
}

test('a disabled stack announces its action and state, preserving the selected trait', () => {
  const action = (disabled: boolean) => (
    <XStack
      role="button"
      disabled={disabled}
      onPress={vi.fn()}
      accessibilityState={{ selected: true }}
    >
      <SizableText>Save</SizableText>
    </XStack>
  )
  const page = render(action(true), { wrapper })
  const target = page.getByRole('button', {
    name: 'Save',
    selected: true,
    disabled: true,
  })
  expect(target.props.onResponderGrant).toBeUndefined()
  page.rerender(action(false))
  expect(
    page.getByRole('button', { name: 'Save', selected: true, disabled: false })
  ).toBe(target)
})

test('a disabled field exposes its name, host ID and disabled state independently of readOnly', () => {
  const field = (disabled: boolean, readOnly: boolean) => (
    <Input
      id="venue-search"
      accessibilityLabel="Find venues"
      accessibilityState={{ busy: true }}
      disabled={disabled}
      readOnly={readOnly}
    />
  )
  const page = render(field(true, false), { wrapper })
  const host = page.getByLabelText('Find venues')
  expect(host.props.accessibilityState?.busy).toBe(true)
  expect(host.props['aria-disabled'] ?? host.props.accessibilityState?.disabled).toBe(
    true
  )
  expect(host.type).toBe('TextInput')
  expect(host.props.nativeID ?? host.props.id).toBe('venue-search')
  expect(host.props.editable).toBe(false)
  page.rerender(field(false, true))
  const readOnly = page.getByLabelText('Find venues')
  expect(
    readOnly.props['aria-disabled'] ?? readOnly.props.accessibilityState?.disabled
  ).not.toBe(true)
  expect(readOnly.props.editable).toBe(false)
})

test.each(['light', 'dark'])(
  'field validation and inline draft errors use the same %s error text',
  (theme) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <Field invalid>
          <Input prefix="ID" />
          <Field.Error>Permit is locked</Field.Error>
        </Field>
        <Field invalid>
          <PhoneField label="Office" />
          <Field.Error>Verify your number</Field.Error>
        </Field>
        <CodeInput label="Code" testID="code" />
        <NumberField label="Weight" testID="weight" max="1" />
        <CurrencyField label="Cost" testID="cost" currency="USD" locale="en-US" />
      </ThestralUIProvider>
    )
    fireEvent.changeText(page.getByTestId('code'), 'X')
    fireEvent.changeText(page.getByTestId('weight'), '2')
    fireEvent.changeText(page.getByTestId('cost'), '1.234')
    const style = (text: string) => paintedStyle(page.getByText(text).props.style, theme)
    const { color, fontSize } = style('Permit is locked')
    const red = tailwindColors[theme === 'dark' ? 'red-400' : 'red-600']
    expect(normalizeCSSColor(color)).toEqual(normalizeCSSColor(red))
    for (const message of [
      'Verify your number',
      'Check the code and try again',
      'Outside the allowed range',
      'Use at most 2 decimal places',
    ]) {
      expect(style(message), message).toMatchObject({ color, fontSize })
    }
  }
)

test('a field forwards autofocus and honors its native override', () => {
  const page = render(<Input testID="search" autoFocus />, { wrapper })
  expect(page.getByTestId('search').props.autoFocus).toBe(true)
  page.rerender(<Input testID="search" autoFocus autoFocusNative={false} />)
  expect(page.getByTestId('search').props.autoFocus).toBe(false)
})

test.each([
  ['single line', Input, false],
  ['multiline', TextArea, true],
] as const)(
  '%s text accepts whole native replacements without key presses',
  (_, Field, multiline) => {
    const onChangeText = vi.fn()
    const onKeyDown = vi.fn()
    const page = render(
      <Field
        testID="note"
        value="Meet"
        onChangeText={onChangeText}
        onKeyDown={onKeyDown}
      />,
      { wrapper }
    )
    const field = page.getByTestId('note')
    expect(field.type).toBe('TextInput')
    expect(field.props.editable).toBe(true)
    expect(Boolean(field.props.multiline)).toBe(multiline)
    // Handwriting can insert or revise whole words without emitting keyboard events.
    fireEvent.changeText(field, 'Meet at the park')
    fireEvent.changeText(field, 'Meet at the market')
    expect(onChangeText.mock.calls).toEqual([
      ['Meet at the park'],
      ['Meet at the market'],
    ])
    expect(onKeyDown).not.toHaveBeenCalled()
  }
)

test('password masking is independent of the chosen keyboard', () => {
  const page = render(<Input testID="pin" type="password" keyboardType="number-pad" />, {
    wrapper,
  })
  expect(page.getByTestId('pin').props).toMatchObject({
    secureTextEntry: true,
    keyboardType: 'number-pad',
  })
  page.rerender(<Input testID="pin" type="password" inputMode="numeric" />)
  expect(page.getByTestId('pin').props).toMatchObject({
    secureTextEntry: true,
    inputMode: 'numeric',
  })
  page.rerender(<Input testID="pin" type="password" secureTextEntry={false} />)
  expect(page.getByTestId('pin').props.secureTextEntry).toBe(false)
  page.rerender(<Input testID="pin" type="number" secureTextEntry />)
  expect(page.getByTestId('pin').props).toMatchObject({
    secureTextEntry: true,
    keyboardType: 'decimal-pad',
    inputMode: 'decimal',
  })
  page.rerender(<Input testID="pin" type="number" step={1} secureTextEntry />)
  expect(page.getByTestId('pin').props).toMatchObject({
    secureTextEntry: true,
    keyboardType: 'number-pad',
    inputMode: 'numeric',
  })
})

test('native list actions expose a control trait, keep an explicit role and leave static rows ungrouped', () => {
  const page = render(
    <YStack>
      <SizableText accessibilityRole="header">Nearby</SizableText>
      <ListItem title="Garden" subTitle="Open" onPress={vi.fn()} />
      <ListItem
        title="Museums"
        accessibilityRole="tab"
        accessibilityState={{ selected: true }}
        onPress={vi.fn()}
      />
      <ListItem testID="static" title="Hours" />
      <Button onPress={vi.fn()}>Continue</Button>
    </YStack>,
    { wrapper }
  )
  expect(page.getByTestId('static').props.accessible).not.toBe(true)
  expect(page.getAllByRole(/^(header|heading|button|tab)$/)).toEqual([
    page.getByRole('header', { name: 'Nearby' }),
    page.getByRole('button', { name: 'Garden Open' }),
    page.getByRole('tab', { name: 'Museums', selected: true }),
    page.getByRole('button', { name: 'Continue' }),
  ])
})

test('a modal stack sends its isolation flag to the native view and can clear it', () => {
  const view = (modal: boolean) => <YStack testID="sheet" aria-modal={modal} />
  const page = render(view(true), { wrapper })
  expect(page.getByTestId('sheet').props.accessibilityViewIsModal).toBe(true)
  page.rerender(view(false))
  expect(page.getByTestId('sheet').props.accessibilityViewIsModal).toBe(false)
})

test('an explicit disabled state on a Button matches the inactive responder', () => {
  const page = render(
    <Button onPress={vi.fn()} accessibilityState={{ disabled: true, busy: true }}>
      Pay
    </Button>,
    { wrapper }
  )
  const target = page.getByRole('button', { name: 'Pay', busy: true, disabled: true })
  expect(target.props.onResponderGrant).toBeUndefined()
})

test('an authored native role takes precedence over the Button default and yields to an explicit role', () => {
  const page = render(<Button accessibilityRole="link">Map</Button>, { wrapper })
  expect(page.getByRole('link', { name: 'Map' })).toBeTruthy()
  page.rerender(
    <Button role="tab" accessibilityRole="link">
      Map
    </Button>
  )
  expect(page.getByRole('tab', { name: 'Map' })).toBeTruthy()
})

test.each(['plain', 'scroll', 'sheet', 'sheet-scroll'])(
  'compact Button and stack keep the platform touch area in %s content',
  (place) => {
    const minimum = process.env.TEST_NATIVE_PLATFORM === 'android' ? 48 : 44
    const onPress = vi.fn()
    const controls = (
      <YStack width={200} padding={12} gap={24} alignItems="flex-start">
        <Button
          testID="compact"
          width={31}
          height={31}
          minWidth={0}
          minHeight={0}
          onPress={onPress}
        >
          Pay
        </Button>
        <XStack testID="pay" role="button" width={160} height={31} onPress={onPress}>
          <SizableText>Pay bill</SizableText>
        </XStack>
      </YStack>
    )
    let content = controls
    if (place === 'scroll') content = <ScrollView>{content}</ScrollView>
    if (place === 'sheet-scroll') content = <Sheet.ScrollView>{content}</Sheet.ScrollView>
    if (place.startsWith('sheet')) {
      content = (
        <Sheet open snapPointsMode="fit">
          <Sheet.Container overflow="hidden">{content}</Sheet.Container>
        </Sheet>
      )
    }
    const page = render(content, { wrapper })

    for (const id of ['compact', 'pay']) {
      const host = page.getByTestId(id)
      const { width, height } = sheet.flatten(host.props.style)
      expect(height).toBe(31)
      expect(width).toBe(id === 'pay' ? 160 : 31)
      const x = 12
      const y = id === 'compact' ? 12 : 12 + 31 + 24
      act(() => host.props.onLayout({ nativeEvent: { layout: { x, y, width, height } } }))
      const { left, right, top, bottom } = host.props.hitSlop
      expect(width + left + right).toBe(Math.max(width, minimum))
      expect(height + top + bottom).toBe(minimum)
      // Each edge fits in the 12-unit outer padding or its share of the 24-unit gap.
      expect(Math.max(left, right, top, bottom)).toBeLessThanOrEqual(12)
      const event = pressEvent(x + width / 2, y - top + 1)
      event.currentTarget.measure = (callback) => callback(0, 0, width, height, x, y)
      act(() => {
        expect(host.props.onStartShouldSetResponder(event)).toBe(true)
        host.props.onResponderGrant(event)
        host.props.onResponderRelease(event)
      })
    }
    expect(onPress).toHaveBeenCalledTimes(2)
  }
)

test('a quiet Button keeps its transparent edge when disabled', () => {
  const page = render(
    <Button variant="quiet" disabled>
      Reset
    </Button>,
    { wrapper }
  )
  const host = page.getByRole('button', { name: 'Reset', disabled: true })
  expect(sheet.flatten(host.props.style)).toMatchObject({
    borderStyle: 'solid',
    borderTopColor: 'transparent',
  })
})

test('a disabled outlined Button fits its dashed contour when large text reflows', () => {
  const onLayout = vi.fn()
  const radius = { rounded: 'full' } as const satisfies Partial<
    Record<
      keyof typeof defaultConfig.shorthands,
      keyof typeof defaultConfig.tokens.radius
    >
  >
  const page = render(
    <Button variant="outlined" size={false} disabled {...radius} onLayout={onLayout}>
      Slots unavailable
    </Button>,
    { wrapper }
  )
  const host = page.getByRole('button', { disabled: true })
  expect(sheet.flatten(host.props.style).borderStyle).toBe('dashed')
  for (const [width, height] of [
    [354, 250],
    [354, 56],
    [80, 220],
    [0, 0],
  ]) {
    const event = { nativeEvent: { layout: { width, height, x: 0, y: 0 } } }
    act(() => host.props.onLayout(event))
    const style = sheet.flatten(host.props.style)
    expect(style.borderRadius ?? style.borderTopLeftRadius).toBe(
      Math.min(width, height) / 2
    )
    expect(onLayout).toHaveBeenLastCalledWith(event)
  }
})

test('clipping scales unequal corners by one factor across every edge', () => {
  const page = render(
    <XStack
      testID="clip"
      overflow="hidden"
      width={200}
      height={80}
      borderTopLeftRadius={140}
      borderTopRightRadius={20}
      borderBottomLeftRadius={20}
      borderBottomRightRadius={60}
    />,
    { wrapper }
  )
  const style = sheet.flatten(page.getByTestId('clip').props.style)
  expect(style).toMatchObject({
    borderTopLeftRadius: 70,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 30,
  })
})

test('intrinsic clipped frames retain their corners before layout and while clipping changes', () => {
  const onLayout = vi.fn()
  const view = (clip: boolean) => (
    <YStack
      testID="frame"
      borderRadius={12}
      overflow={clip ? 'hidden' : 'visible'}
      onLayout={onLayout}
    />
  )
  const page = render(view(true), { wrapper })
  const host = page.getByTestId('frame')
  const radius = () => {
    const style = sheet.flatten(host.props.style)
    return style.borderRadius ?? style.borderTopLeftRadius
  }
  const resize = (width: number, height: number) =>
    act(() =>
      host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } })
    )
  expect(radius()).toBe(12)
  resize(300, 16)
  expect(radius()).toBe(8)
  page.rerender(view(false))
  resize(300, 40)
  page.rerender(view(true))
  expect(radius()).toBe(12)
  expect(onLayout).toHaveBeenCalledTimes(2)
})

test.each([
  { overflow: 'scroll' },
  { outlineStyle: 'dotted' },
  { borderStyle: 'dotted' },
] as const)(
  'fits rounded geometry for %j without adding a layout listener to a solid pill',
  (drawing) => {
    const page = render(
      <YStack>
        <XStack testID="draw" width={200} height={50} borderRadius={180} {...drawing} />
        <XStack
          testID="solid"
          width={200}
          height={50}
          borderRadius={180}
          borderStyle="solid"
        />
      </YStack>,
      { wrapper }
    )
    const draw = sheet.flatten(page.getByTestId('draw').props.style)
    expect(draw.borderRadius ?? draw.borderTopLeftRadius).toBe(25)
    const solid = page.getByTestId('solid')
    expect(solid.props.onLayout).toBeUndefined()
    const original = sheet.flatten(solid.props.style)
    expect(original.borderRadius ?? original.borderTopLeftRadius).toBe(180)
  }
)

test('detached controls ignore queued native layout before reading geometry', () => {
  const delivered = vi.fn()
  const content = (
    <YStack>
      <Button testID="reserve" onPress={() => {}}>
        Reserve
      </Button>
      <XStack testID="clip" overflow="hidden" borderRadius={24} onLayout={delivered} />
    </YStack>
  )
  const screen = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>{content}</Activity>
  )
  const page = render(screen('visible'), { wrapper })
  const callbacks = () =>
    ['reserve', 'clip'].map((id) => page.getByTestId(id).props.onLayout)
  const layout = vi.fn(() => ({ width: 40, height: 24, x: 0, y: 0 }))
  const event = {
    nativeEvent: {
      get layout() {
        return layout()
      },
    },
  }
  const initial = callbacks()
  page.rerender(screen('hidden'))
  act(() => initial.forEach((receive) => receive(event)))
  expect(layout).not.toHaveBeenCalled()
  expect(delivered).not.toHaveBeenCalled()
  page.rerender(screen('visible'))
  const restored = callbacks()
  act(() => restored.forEach((receive) => receive(event)))
  expect(layout).toHaveBeenCalled()
  expect(delivered).toHaveBeenCalledOnce()
  layout.mockClear()
  page.unmount()
  act(() => restored.forEach((receive) => receive(event)))
  expect(layout).not.toHaveBeenCalled()
})
