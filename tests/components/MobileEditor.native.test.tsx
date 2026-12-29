import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Input, TextArea } from '@thestralui/ui/components/forms/input/index'
import { Input as SkinnedInput, TextArea as SkinnedTextArea } from 'thestralui'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { createContext, createRef, createElement, use } from 'react'
import type { TextInputProps } from 'react-native'
import * as Native from 'react-native'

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
  return root.find(
    (node) => typeof node.type === 'string' && [system, 'TextInput'].includes(node.type)
  ).props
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

test('a single-line length limit reaches the native text editor', async () => {
  expect((await editor({ maxLength: 4 })).maxLength).toBe(4)
})

test.each(['onFocus', 'onBlur'] as const)(
  'a single-line editor forwards %s even when it is the only listener',
  async (name) => {
    const listener = vi.fn()
    const input = await editor({ [name]: listener })
    const event = { nativeEvent: { target: 7, text: 'draft' } }
    input[name](event)
    expect(listener).toHaveBeenCalledExactlyOnceWith(event)
  }
)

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
  test('iOS forwards the React Native ASCII number pad and independent spelling policy', async () => {
    const options = {
      keyboardType: 'ascii-capable-number-pad',
      autoCorrect: false,
      spellCheck: true,
    } satisfies Pick<TextInputProps, 'keyboardType' | 'autoCorrect' | 'spellCheck'>
    expect((await editor(options)).configuration).toMatchObject(options)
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

test('native values are strings even when supplied by HTML callers', async () => {
  const number = await editor({ value: 27 })
  expect(number.configuration?.value ?? number.value).toBe('27')
  const array = await editor({ value: ['a', 'b'], rows: 2 })
  expect(array.value).toBe('a,b')
})

test('hidden and inert editors cannot be activated', async () => {
  const hidden = await mount(<Input native hidden />)
  expect(hidden.findAllByType(system as never)).toHaveLength(0)
  expect(hidden.findAllByType('TextInput' as never)).toHaveLength(0)
  const inert = await editor({ inert: true })
  expect(inert.configuration?.disabled ?? inert.editable === false).toBe(true)
  expect(inert.pointerEvents ?? flat(inert).pointerEvents).toBe('none')
})

test('multiline editor resolves tokens before passing caret and placeholder colors', async () => {
  const props = await editor({
    rows: 3,
    placeholderTextColor: 'background',
    selectionColor: 'color',
  })
  const color = (value: any) => value?.dynamic?.dark ?? value
  expect(color(props.placeholderTextColor)).toBe(config.themes.dark.background.val)
  expect(color(props.selectionColor)).toBe(config.themes.dark.color.val)
})

test('an imperative editor ref reaches a real TextInput', async () => {
  const ref = createRef<React.ComponentRef<typeof Input>>()
  const editor = { clear: vi.fn(), isFocused: vi.fn(() => true), setSelection: vi.fn() }
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <Input native ref={ref} />
      </ThestralUIProvider>,
      { createNodeMock: (node) => (node.type === 'TextInput' ? editor : null) }
    )
  })
  expect(tree!.root.findAllByType('TextInput' as never)).toHaveLength(1)
  expect(ref.current).toBe(editor)
})

test('native selection changes notify onSelect', async () => {
  const onSelect = vi.fn()
  const props = await editor({ onSelect })
  const event = { nativeEvent: { selection: { start: 1, end: 3 } } }
  props.onSelectionChange(event)
  expect(onSelect).toHaveBeenCalledWith(event)
})

test('negative numeric ranges have a keyboard with a minus sign', async () => {
  const input = await editor({ type: 'number', min: -10, step: 1 })
  expect(input.configuration?.keyboardType ?? input.keyboardType).toBe('default')
  expect(input.inputMode).not.toBe('numeric')
})

test('one native Return press produces one keydown', async () => {
  const onKeyDown = vi.fn()
  const props = await editor({ onKeyDown })
  props.onKeyPress({ nativeEvent: { key: 'Enter' } })
  props.onSubmitEditing({ nativeEvent: { text: 'one' } })
  expect(onKeyDown).toHaveBeenCalledOnce()
})

test('a rejected controlled edit cannot return on release', async () => {
  const props = await editor({ value: 'accepted' })
  await act(async () => props.onInputChange({ nativeEvent: { value: 'rejected' } }))
  expect((await editor()).configuration.value).toBe('accepted')
})

test('an explicit input mode wins over the HTML type', async () => {
  expect(await editor({ inputMode: 'email', type: 'number' })).toMatchObject({
    inputMode: 'email',
  })
})

test('row budget includes the vertical insets', async () => {
  const props = await editor({
    rows: 3,
    lineHeight: '20px',
    paddingTop: 5,
    paddingBottom: 7,
    borderWidth: 2,
  })
  expect(flat(props).height).toBe(76)
})

if (!android)
  test('iOS keeps password generation rules', async () => {
    expect(await editor({ passwordRules: 'minlength: 12;' })).toMatchObject({
      passwordRules: 'minlength: 12;',
    })
  })

if (!android)
  test('iOS keeps the responder termination choice', async () => {
    expect(await editor({ rejectResponderTermination: false })).toMatchObject({
      rejectResponderTermination: false,
    })
  })

test('accessibility actions and gesture handlers reach the editor', async () => {
  const onAccessibilityAction = vi.fn(),
    onAccessibilityTap = vi.fn()
  const props = await editor({
    onAccessibilityAction,
    onAccessibilityTap,
    accessibilityActions: [{ name: 'activate' }],
  })
  expect(props).toMatchObject({
    onAccessibilityAction,
    onAccessibilityTap,
    accessibilityActions: [{ name: 'activate' }],
  })
})

test('disabled multiline fields report disabled accessibility state', async () => {
  const props = await editor({ disabled: true, rows: 3 })
  expect(props.accessibilityState?.disabled ?? props['aria-disabled']).toBe(true)
})

test('custom placeholder, selection and caret colors reach the native text host', async () => {
  expect(
    await editor({
      placeholderTextColor: '#336699',
      selectionColor: '#cceeff',
      cursorColor: '#113355',
    })
  ).toMatchObject({
    placeholderTextColor: '#336699',
    selectionColor: '#cceeff',
    cursorColor: '#113355',
  })
})

if (!android)
  test('iOS keeps automatic return-key enablement', async () => {
    expect(await editor({ enablesReturnKeyAutomatically: true })).toMatchObject({
      enablesReturnKeyAutomatically: true,
    })
  })

test('native editor preserves the configured return action or Android label', async () => {
  if (android)
    expect((await editor({ returnKeyLabel: 'Attach' })).returnKeyLabel).toBe('Attach')
  expect((await editor({ returnKeyType: 'go' })).returnKeyType).toBe('go')
})

test('a required control is identified to assistive technology', async () => {
  const props = await editor({ required: true })
  expect(props.accessibilityHint).toBeTruthy()
})

test('positioning and visibility reach the system field', async () => {
  const props = await editor({ position: 'absolute', top: 7, opacity: 0 })
  expect(flat(props)).toMatchObject({ position: 'absolute', top: 7, opacity: 0 })
})

test('the mobile editor receives explicit and default selection on focus', async () => {
  expect(
    (await editor({ selectTextOnFocus: true })).configuration.selectTextOnFocus
  ).toBe(true)
  expect((await editor({ readOnly: true })).configuration).toMatchObject({
    readOnly: true,
    selectTextOnFocus: true,
  })
})

if (!android)
  test('iOS uses the requested keyboard appearance', async () => {
    expect(await editor({ keyboardAppearance: 'dark' })).toMatchObject({
      keyboardAppearance: 'dark',
    })
  })

test('multiline false suppresses the row budget', async () => {
  const root = await mount(<TextArea native multiline={false} rows={5} />)
  const node = root.find(
    (n) => typeof n.type === 'string' && [system, 'TextInput'].includes(n.type)
  )
  expect(flat(node.props).height ?? 0).toBeLessThan(80)
})

if (android)
  test('rows and native numberOfLines choose the same line count', async () => {
    const root = await mount(<TextArea native rows={4} numberOfLines={2} />)
    expect(root.findByType('TextInput' as never).props.numberOfLines).toBe(4)
  })

test('row sizing resolves a prefixed line-height token', async () => {
  const props = await editor({ rows: 3, lineHeight: '$lg' })
  expect(flat(props).height).toBe(84)
})

test('row sizing follows the selected font size', async () => {
  const props = await editor({ rows: 3, fontSize: 'xl' })
  expect(flat(props).height).toBe(84)
})

test('multiline editors keep the requested rows visible at large text sizes', async () => {
  const Scale = createContext(1)
  const dimensions = vi.spyOn(Native, 'useWindowDimensions').mockImplementation(() => ({
    width: 402,
    height: 874,
    scale: 3,
    fontScale: use(Scale),
  }))
  const scale = vi.spyOn(Native.PixelRatio, 'getFontScale')
  // Keep the editors mounted and change only the window's font scale.
  const editors = (
    <>
      <SkinnedTextArea width={240} placeholder="Record details" />
      <TextArea native rows={3} lineHeight="20px" />
      <Input native rows={2} lineHeight="20px" maxFontSizeMultiplier={1.5} />
      <TextArea rows={2} lineHeight="20px" allowFontScaling={false} />
      <TextArea rows={3} lineHeight="20px" height={88} />
    </>
  )
  const heightsAt = async (fontScale: number) => {
    scale.mockReturnValue(fontScale)
    const root = await mount(<Scale value={fontScale}>{editors}</Scale>)
    return root.findAllByType('TextInput' as never).map((node) => flat(node.props).height)
  }
  try {
    const regular = await heightsAt(1)
    expect(regular.slice(1)).toEqual([60, 40, 40, 88])
    const enlarged = await heightsAt(3.571)
    expect(enlarged[0] - regular[0]).toBeCloseTo(3 * 20 * (3.571 - 1))
    expect(enlarged[1]).toBeCloseTo(3 * 20 * 3.571)
    expect(enlarged.slice(2)).toEqual([60, 40, 88])
    expect(await heightsAt(1)).toEqual(regular)
  } finally {
    scale.mockRestore()
    dimensions.mockRestore()
  }
})

test('explicit native font scaling limits are preserved', async () => {
  expect(
    await editor({ allowFontScaling: true, maxFontSizeMultiplier: 1.5 })
  ).toMatchObject({ allowFontScaling: true, maxFontSizeMultiplier: 1.5 })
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

test('the other mobile platform does not activate native decoration', async () => {
  const root = await mount(<Input native={android ? 'ios' : 'android'} />)
  expect(root.findAllByType(system as never)).toHaveLength(0)
})

test('the configured selection range reaches the native editor', async () => {
  const selection = { start: 1, end: 3 }
  expect((await editor({ selection })).selection).toEqual(selection)
})

test('native editing completion reaches the application', async () => {
  const onEndEditing = vi.fn()
  const props = await editor({ onEndEditing })
  props.onEndEditing({ nativeEvent: { text: 'final' } })
  expect(onEndEditing).toHaveBeenCalledOnce()
})

if (!android)
  test('iOS assigns the test identifier to only the actual input', async () => {
    const props = await editor({ testID: 'editor' })
    expect(props.configuration.testID).toBe('editor')
    expect(props.testID).toBeUndefined()
  })

test('selection notifications reach the application', async () => {
  const onSelectionChange = vi.fn()
  const props = await editor({ onSelectionChange })
  props.onSelectionChange({ nativeEvent: { selection: { start: 1, end: 3 } } })
  expect(onSelectionChange).toHaveBeenCalledOnce()
})
