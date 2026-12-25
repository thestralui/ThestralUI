import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Input, TextArea } from '@thestralui/input'
import { Input as SkinnedInput } from 'thestralui'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { createRef, createElement } from 'react'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const system = android ? 'MaterialTextFieldView' : 'SystemInputView'
let tree: ReactTestRenderer | undefined
async function mount(child: React.ReactNode) {
  const app = (
    <ThestralUIProvider config={config} defaultTheme="dark">
      {child}
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
  return tree!.root
}

async function editor(props: Record<string, unknown> = {}) {
  const root = await mount(<Input native {...props} />)
  return root.find((node) => node.type === system || node.type === 'TextInput').props
}

function flat(props: Record<string, unknown>): Record<string, any> {
  return Object.assign({}, ...[props.style].flat(Infinity))
}

afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

test('fractional step base keeps the decimal keyboard', async () => {
  const input = await editor({ type: 'number', step: 1, min: 0.5 })
  expect(input.configuration?.keyboardType ?? input.keyboardType).toBe('decimal-pad')
})

test('asChild uses the supplied editor host', async () => {
  const root = await mount(
    <Input native asChild>
      {createElement('custom-editor')}
    </Input>
  )
  expect(root.findAllByType('custom-editor' as never)).toHaveLength(1)
})

test('a noninteractive editor passes touches to the next layer', async () => {
  const input = await editor({ pointerEvents: 'none' })
  expect(input.pointerEvents ?? flat(input).pointerEvents).toBe('none')
})

test('an explicit submit policy stays on the focused editor', async () => {
  expect(await editor({ submitBehavior: 'submit', blurOnSubmit: false })).toMatchObject({
    submitBehavior: 'submit',
    blurOnSubmit: false,
  })
})

test('a multiline editor resolves flat geometry and line height', async () => {
  const input = await editor({ rows: 4, width: 120, lineHeight: '20px' })
  expect(flat(input)).toMatchObject({ width: 120, height: 80 })
})

if (android)
  test('Android keeps hardware focus order on the editor', async () => {
    expect(await editor({ nextFocusDown: 33, nextFocusForward: 44 })).toMatchObject({
      nextFocusDown: 33,
      nextFocusForward: 44,
    })
  })

if (!android)
  test('iOS attaches a named keyboard accessory', async () => {
    expect(
      await editor({
        inputAccessoryViewID: 'done',
        inputAccessoryViewButtonLabel: 'Done',
      })
    ).toMatchObject({
      inputAccessoryViewID: 'done',
      inputAccessoryViewButtonLabel: 'Done',
    })
  })

test('keydown preserves the native target and reported modifiers', async () => {
  const onKeyDown = vi.fn()
  const input = await editor({ onKeyDown })
  const preventDefault = vi.fn()
  input.onKeyPress({
    target: 17,
    currentTarget: 17,
    preventDefault,
    nativeEvent: { key: 'K', shiftKey: true, metaKey: true },
  })
  expect(onKeyDown.mock.calls[0][0]).toMatchObject({
    key: 'K',
    target: 17,
    currentTarget: 17,
    shiftKey: true,
    metaKey: true,
  })
  onKeyDown.mock.calls[0][0].preventDefault()
  expect(preventDefault).toHaveBeenCalledOnce()
})

test('invalid constraints prevent native submissions and report invalidity', async () => {
  for (const [constraints, text] of [
    [{ min: 10, type: 'number' }, '9'],
    [{ max: 10, type: 'number' }, '11'],
    [{ pattern: '[A-Z]+' }, 'abc'],
    [{ minLength: 4 }, 'abc'],
  ] as const) {
    const onSubmitEditing = vi.fn(),
      onInvalid = vi.fn()
    const input = await editor({ ...constraints, onSubmitEditing, onInvalid })
    input.onSubmitEditing({ nativeEvent: { text } })
    expect(onSubmitEditing).not.toHaveBeenCalled()
    expect(onInvalid).toHaveBeenCalledOnce()
  }
})

test('explicit capitalization reaches the editor', async () => {
  expect(await editor({ autoCapitalize: 'none' })).toMatchObject({
    autoCapitalize: 'none',
  })
})

test('the editor honors the context menu opt-out', async () => {
  expect(await editor({ contextMenuHidden: true })).toMatchObject({
    contextMenuHidden: true,
  })
})

if (!android)
  test('iOS honors clearing on focus and the clear button', async () => {
    expect(
      await editor({ clearButtonMode: 'while-editing', clearTextOnFocus: true })
    ).toMatchObject({ clearButtonMode: 'while-editing', clearTextOnFocus: true })
  })

if (android)
  test('Android exposes the requested live region', async () => {
    expect(await editor({ accessibilityLiveRegion: 'polite' })).toMatchObject({
      accessibilityLiveRegion: 'polite',
    })
  })

test('skinned input can shrink into a narrow row', async () => {
  const root = await mount(<SkinnedInput width={28} />)
  const style = flat(root.findByType('TextInput' as never).props)
  expect(style.minWidth ?? 0).toBeLessThanOrEqual(28)
  expect((style.paddingLeft ?? 0) + (style.paddingRight ?? 0)).toBeLessThan(28)
})

test('a native field shares row space and respects width', async () => {
  const input = await editor({ width: 140, flexShrink: 1 })
  expect(flat(input)).toMatchObject({ width: 140, flexShrink: 1 })
})

test('native field writes and aligns in the requested direction', async () => {
  const input = await editor({ direction: 'rtl', textAlign: 'right' })
  expect(flat(input)).toMatchObject({ writingDirection: 'rtl', textAlign: 'right' })
})

test('the editable control receives its hint', async () => {
  expect(await editor({ accessibilityHint: 'Enter your name' })).toMatchObject({
    accessibilityHint: 'Enter your name',
  })
})

test('Android keeps external label references and native ids', async () => {
  expect(
    await editor({ accessibilityLabelledBy: 'caption', nativeID: 'editor' })
  ).toMatchObject({ accessibilityLabelledBy: 'caption', nativeID: 'editor' })
})

test('the editor keeps its role and supplied state', async () => {
  expect(
    await editor({
      accessibilityRole: 'search',
      accessibilityState: { busy: true },
      'aria-invalid': true,
    })
  ).toMatchObject({
    accessibilityRole: 'search',
    accessibilityState: { busy: true },
    'aria-invalid': true,
  })
})

test('the editor can be hidden from assistive technology', async () => {
  expect(
    await editor({
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    })
  ).toMatchObject({
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  })
})

test('native text accepts font and foreground customizations', async () => {
  const input = await editor({ fontSize: 22, color: '#125577' })
  expect(flat(input)).toMatchObject({ fontSize: 22, color: '#125577' })
})

test('the decorated field follows the provider scheme', async () => {
  const props = await editor()
  expect(android ? props.configuration.dark : props.configuration.scheme).toBe(
    android ? true : 'dark'
  )
})

test('native onLayout reaches the application', async () => {
  const onLayout = vi.fn()
  const props = await editor({ onLayout })
  props.onLayout({ nativeEvent: { layout: { width: 40, height: 20, x: 0, y: 0 } } })
  expect(onLayout).toHaveBeenCalledOnce()
})

test('native keypress and keydown listeners receive the typed key', async () => {
  const onKeyPress = vi.fn(),
    onKeyDown = vi.fn()
  const props = await editor({ onKeyPress, onKeyDown })
  props.onKeyPress({ nativeEvent: { key: 'T' } })
  expect(onKeyPress).toHaveBeenCalledOnce()
  expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: 'T' }))
})

test('decorated native width stays capped by the parent', async () => {
  const input = await editor({ style: { width: 1000 } })
  expect(flat(input).maxWidth).toBe('100%')
})
