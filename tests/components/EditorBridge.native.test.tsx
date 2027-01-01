import { pressEvent } from '@thestralui/test-native/pressEvent'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Field } from '@thestralui/ui/components/forms/field/index'
import { focusFocusable } from 'thestralui/unstyled'
import { Form, useFormContext } from '@thestralui/ui/components/forms/form/index'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { createRef, useLayoutEffect } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterAll, afterEach, expect, test, vi } from 'vitest'
import { SystemTextField } from '@thestralui/ui/components/forms/input/system-text-field.native'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const { Keyboard, TextInputState, scrollResponder } = require('./editorResponders.cjs')
const { Pressable } = require('react-native')
const renderer = require('react-native/react-private-interface')
const originalRegistry = renderer.TextInputState
renderer.TextInputState = TextInputState
afterAll(() => {
  renderer.TextInputState = originalRegistry
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const system =
  process.env.TEST_NATIVE_PLATFORM === 'android'
    ? 'MaterialTextFieldView'
    : 'SystemInputView'
const input = () => tree!.root.findByType(system as never).props
const text = () => tree!.root.findByType('TextInput' as never).props
let tree: ReactTestRenderer | undefined
const commands = () => ({ focus: vi.fn(), blur: vi.fn(), setSelection: vi.fn() })
const bounds = { measure: vi.fn(), measureInWindow: vi.fn(), measureLayout: vi.fn() }
const platform = { ...commands(), getNativeRef: () => bounds }
const fallback = commands()
async function render(child: React.ReactNode) {
  const app = <ThestralUIProvider config={config}>{child}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(app)
    else
      tree = create(app, {
        createNodeMock: ({ type }) =>
          type === system ? platform : type === 'TextInput' ? fallback : null,
      })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.clearAllMocks()
})

test.each(['Input', 'SystemTextField'])(
  '%s acknowledges native edits even when its owner rejects a value',
  async (name) => {
    const change = vi.fn()
    await render(
      name === 'Input' ? (
        <Input native value="controlled" onChangeText={change} />
      ) : (
        <SystemTextField label="Name" value="controlled" onValueChange={change} />
      )
    )
    const { stepContext } = input().configuration
    expect(input().configuration.textEventCount).toBe(0)
    const send = (textEventCount: number, value: string) =>
      input().onInputChange({ nativeEvent: { stepContext, textEventCount, value } })
    await act(async () => {
      send(3, 'new')
      send(2, 'old')
      send(3, 'duplicate')
    })
    expect(change).toHaveBeenCalledExactlyOnceWith('new')
    expect(input().configuration).toMatchObject({
      stepContext,
      textEventCount: 3,
      value: 'controlled',
    })
  }
)

test('the current listener refuses queued events from the previous record', async () => {
  const change = vi.fn()
  const scene = (name: string) => (
    <Input native name={name} defaultValue={name} onChangeText={change} />
  )
  await render(scene('old'))
  const { stepContext } = input().configuration
  expect(stepContext).toEqual(expect.any(String))
  await render(scene('new'))
  expect(input().configuration.stepContext).not.toBe(stepContext)
  await act(async () => {
    input().onInputChange({
      nativeEvent: { stepContext, textEventCount: 8, value: 'late' },
    })
    input().onInputFocus({ nativeEvent: { stepContext } })
  })
  expect(change).not.toHaveBeenCalled()
  expect(input().configuration).toMatchObject({ value: 'new', textEventCount: 0 })
  await render(<Input native name="new" rows={3} />)
  expect(fallback.focus).not.toHaveBeenCalled()
})

test('only a focused editor hands its draft and range to the replacement host', async () => {
  const layout = vi.fn()
  const layoutEvent = { nativeEvent: { layout: { x: 0, y: 0, width: 240, height: 64 } } }
  let handle: { isFocused(): boolean } | null = null
  const scene = (rows: number, id = 'address') => (
    <Input
      native
      id={id}
      rows={rows}
      defaultValue="original"
      onLayout={layout}
      ref={(node) => {
        handle = node as typeof handle
      }}
    />
  )
  await render(scene(1))
  const { stepContext } = input().configuration
  const retired = input()
  await act(async () => {
    retired.onInputFocus({ nativeEvent: { stepContext } })
    retired.onInputChange({
      nativeEvent: { stepContext, value: 'edited', textEventCount: 1 },
    })
    retired.onInputSelection({
      nativeEvent: { stepContext, selection: { start: 1, end: 4 } },
    })
  })
  await render(scene(2))
  expect(text().defaultValue).toBe('edited')
  expect(fallback.focus).not.toHaveBeenCalled()
  const multiline = text()
  await act(async () => {
    multiline.onLayout(layoutEvent)
    multiline.onLayout(layoutEvent)
  })
  expect(layout).toHaveBeenCalledTimes(2)
  expect(layout).toHaveBeenLastCalledWith(layoutEvent)
  expect(fallback.focus).toHaveBeenCalledOnce()
  expect(fallback.setSelection).not.toHaveBeenCalled()
  await act(async () => {
    // Android can announce its initial end-of-text caret before focus.
    multiline.onSelectionChange({ nativeEvent: { selection: { start: 6, end: 6 } } })
    multiline.onFocus({})
  })
  expect(fallback.setSelection).toHaveBeenCalledExactlyOnceWith(1, 4)
  await act(async () => {
    multiline.onChangeText('address')
    multiline.onSelectionChange({ nativeEvent: { selection: { start: 6, end: 6 } } })
    retired.onInputBlur({ nativeEvent: { stepContext } })
  })
  await render(scene(1))
  const next = input().configuration
  expect(next.value).toBe('address')
  expect(handle!.isFocused()).toBe(false)
  expect(platform.focus).not.toHaveBeenCalled()
  await act(async () => input().onLayout(layoutEvent))
  expect(platform.focus).toHaveBeenCalledExactlyOnceWith(next.stepContext)
  expect(platform.setSelection).not.toHaveBeenCalled()
  await act(async () =>
    input().onInputFocus({ nativeEvent: { stepContext: next.stepContext } })
  )
  expect(handle!.isFocused()).toBe(true)
  expect(platform.setSelection).toHaveBeenCalledExactlyOnceWith(next.stepContext, 6, 6)
  await act(async () =>
    input().onInputBlur({ nativeEvent: { stepContext: next.stepContext } })
  )
  await render(scene(2))
  await act(async () => text().onLayout(layoutEvent))
  expect(fallback.focus).toHaveBeenCalledOnce()
  await act(async () => text().onFocus({}))
  await render(scene(1, 'other'))
  await act(async () => input().onLayout(layoutEvent))
  expect(platform.focus).toHaveBeenCalledOnce()
  expect(input().configuration.value).toBe('original')
})

test('a Field label and first-invalid form submission focus the same decorated editor', async () => {
  const submit = vi.fn()
  let trigger!: ReturnType<typeof useFormContext>['onSubmit']
  function InvalidField() {
    const { onSubmit } = useFormContext()
    useLayoutEffect(() => {
      trigger = onSubmit
    }, [onSubmit])
    return (
      <Field name="recipient" invalid>
        <Field.Label testID="recipient-label">Recipient</Field.Label>
        <Input native id="recipient" />
      </Field>
    )
  }
  await render(
    <Form onSubmit={submit}>
      <InvalidField />
    </Form>
  )
  const { stepContext } = input().configuration
  const label = tree!.root
    .findAll(
      (node) =>
        node.props.testID === 'recipient-label' &&
        typeof node.props.onPress === 'function'
    )
    .at(-1)
  expect(label).toBeDefined()
  await act(async () => label!.props.onPress({}))
  expect(platform.focus).toHaveBeenCalledExactlyOnceWith(stepContext)
  await act(async () => {
    await trigger!()
  })
  expect(submit).not.toHaveBeenCalled()
  expect(platform.focus).toHaveBeenCalledTimes(2)
  expect(platform.focus).toHaveBeenLastCalledWith(stepContext)
})

test('explicit IDs and public refs address the bound editor and retain native measurements', async () => {
  let handle: {
    focus(): void
    blur(): void
    measureInWindow(fn: () => void): void
  } | null = null
  const scene = (disabled: boolean) => (
    <Input
      native
      id="name"
      disabled={disabled}
      ref={(node) => {
        handle = node as typeof handle
      }}
    />
  )
  await render(scene(false))
  const { stepContext } = input().configuration
  const measure = vi.fn()
  handle!.measureInWindow(measure)
  expect(bounds.measureInWindow).toHaveBeenCalledExactlyOnceWith(measure)
  focusFocusable('name')
  focusFocusable('name', true)
  handle!.focus()
  handle!.blur()
  expect(platform.focus).toHaveBeenCalledTimes(3)
  expect(platform.focus).toHaveBeenLastCalledWith(stepContext)
  expect(platform.blur).toHaveBeenCalledExactlyOnceWith(stepContext)
  await render(scene(true))
  handle!.focus()
  expect(platform.focus).toHaveBeenCalledTimes(3)
})

test('a bound ref clears the draft and focus selection uses the current UTF-16 range', async () => {
  let handle: { clear(): void } | null = null
  const scene = (rows: number) => (
    <Input
      native
      id="recipient"
      defaultValue="before"
      rows={rows}
      ref={(node) => {
        handle = node as typeof handle
      }}
    />
  )
  await render(scene(1))
  const { stepContext } = input().configuration
  await act(async () =>
    input().onInputChange({
      nativeEvent: { value: 'A🪄', stepContext, textEventCount: 1 },
    })
  )
  focusFocusable('recipient', true)
  expect(platform.setSelection).toHaveBeenCalledExactlyOnceWith(stepContext, 0, 3)
  await act(async () => handle!.clear())
  expect(input().configuration).toMatchObject({
    value: '',
    stepContext,
    textEventCount: 1,
  })
  await render(scene(2))
  expect(text().defaultValue).toBe('')
})

test('a retained multiline host hands focus and selection to the system editor after switching native mode', async () => {
  const scene = (native: boolean, rows: number) => (
    <Input native={native} id="address" rows={rows} defaultValue="before" />
  )
  await render(scene(false, 2))
  const original = tree!.root.findByType('TextInput' as never)
  await act(async () => {
    text().onFocus({})
    text().onChangeText('updated')
    text().onSelectionChange({ nativeEvent: { selection: { start: 2, end: 4 } } })
  })
  await render(scene(true, 2))
  expect(tree!.root.findByType('TextInput' as never)).toBe(original)
  await render(scene(true, 1))
  const { stepContext, value } = input().configuration
  expect(value).toBe('updated')
  await act(async () =>
    input().onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 240, height: 36 } } })
  )
  expect(platform.focus).toHaveBeenCalledExactlyOnceWith(stepContext)
  await act(async () => input().onInputFocus({ nativeEvent: { stepContext } }))
  expect(platform.setSelection).toHaveBeenCalledExactlyOnceWith(stepContext, 2, 4)
})

test('proposed UTF-16 edits and marked text events belong to the active editor', async () => {
  const events = vi.fn()
  const scene = (name: string, readOnly = false) => (
    <Input
      native
      name={name}
      readOnly={readOnly}
      onBeforeInput={events}
      onCompositionStart={events}
      onCompositionUpdate={events}
      onCompositionEnd={events}
    />
  )
  await render(scene('one'))
  const { stepContext } = input().configuration
  const range = { start: 1, end: 3 }
  const eventsSent = [
    ['beforeinput', 'に'],
    ['compositionstart', 'に'],
    ['compositionupdate', '日本'],
    ['compositionend', '日本'],
  ]
  const emit = (type: string, data: string) =>
    input().onInputEdit({ nativeEvent: { stepContext, range, type, data } })
  await act(async () => {
    for (const [type, data] of eventsSent) emit(type, data)
  })
  expect(
    events.mock.calls.map(([{ type, data, nativeEvent }]) => [
      type,
      data,
      nativeEvent.range,
    ])
  ).toEqual(eventsSent.map(([type, data]) => [type, data, range]))
  await render(scene('one', true))
  await act(async () => emit('beforeinput', 'blocked'))
  await render(scene('two'))
  await act(async () => emit('compositionend', 'retired'))
  expect(events).toHaveBeenCalledTimes(4)
})

test('a controlled reset preserves the revision, binding and keyboard policy during composition', async () => {
  const scene = (value: string) => (
    <Input native value={value} selectTextOnFocus={false} showSoftInputOnFocus={false} />
  )
  await render(scene('draft'))
  const { stepContext } = input().configuration
  await act(async () => {
    input().onInputChange({
      nativeEvent: { stepContext, textEventCount: 7, value: 'に' },
    })
  })
  await render(scene(''))
  expect(input().configuration).toMatchObject({
    stepContext,
    value: '',
    textEventCount: 7,
    selectTextOnFocus: false,
    showSoftInputOnFocus: false,
  })
})

if (process.env.TEST_NATIVE_PLATFORM === 'android') {
  test('a shorter controlled value clamps both saved selection offsets before host replacement', async () => {
    const scene = (value: string, rows = 1) => (
      <Input native id="account" value={value} rows={rows} />
    )
    await render(scene('a🚂b'))
    const { stepContext } = input().configuration
    await act(async () => {
      input().onInputFocus({ nativeEvent: { stepContext } })
      input().onInputSelection({
        nativeEvent: { stepContext, selection: { start: 1, end: 4 } },
      })
    })
    await render(scene('xyz'))
    expect(input().configuration).toMatchObject({ stepContext, value: 'xyz' })
    await render(scene('xyzzy', 2))
    await act(async () => {
      text().onLayout({ nativeEvent: { layout: { width: 200, height: 64 } } })
      text().onFocus({})
    })
    expect(fallback.setSelection).toHaveBeenCalledExactlyOnceWith(1, 3)
  })

  test.each(['visible-password', 'decimal-pad', 'number-pad'] as const)(
    'Material keeps %s, touch height, selection and IME policies on the same editor',
    async (keyboardType) => {
      const secureTextEntry = keyboardType !== 'visible-password'
      const scene = (readOnly: boolean) => (
        <Input
          native
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          style={{ height: 100 }}
          readOnly={readOnly}
          disableFullscreenUI
          showSoftInputOnFocus={!readOnly}
          selectTextOnFocus
        />
      )
      await render(scene(false))
      const { stepContext } = input().configuration
      expect(input().configuration).toMatchObject({
        keyboardType,
        secureTextEntry,
        disableFullscreenUI: true,
        showSoftInputOnFocus: true,
        selectTextOnFocus: true,
      })
      expect(Object.assign({}, ...input().style.flat(Infinity))).toMatchObject({
        height: 100,
      })
      await render(scene(true))
      expect(input().configuration).toMatchObject({
        stepContext,
        readOnly: true,
        showSoftInputOnFocus: false,
        selectTextOnFocus: true,
      })
    }
  )
  test('a palette change keeps the Material binding and latest input revision', async () => {
    const app = (theme: string) => (
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <Input native showSoftInputOnFocus={false} />
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(app('light'))
    })
    const { stepContext } = input().configuration
    await act(async () =>
      input().onInputChange({
        nativeEvent: { stepContext, textEventCount: 4, value: '中' },
      })
    )
    await act(async () => tree!.update(app('dark')))
    expect(input().configuration).toMatchObject({
      stepContext,
      textEventCount: 4,
      value: '中',
      dark: true,
      showSoftInputOnFocus: false,
    })
  })
} else {
  test('iOS updates special keyboard traits and withdraws queued focus in place', async () => {
    await render(<Input native autoFocus autoCorrect={false} spellCheck />)
    const { stepContext } = input().configuration
    for (const keyboardType of [
      'ascii-capable',
      'numbers-and-punctuation',
      'name-phone-pad',
      'twitter',
      'web-search',
    ] as const) {
      await render(
        <Input
          native
          keyboardType={keyboardType}
          autoFocus={false}
          autoCorrect={false}
          spellCheck
        />
      )
      expect(input().configuration).toMatchObject({
        stepContext,
        keyboardType,
        autoCorrect: false,
        spellCheck: true,
        autoFocus: false,
      })
    }
    await render(<Input native autoCorrect spellCheck={false} />)
    expect(input().configuration).toMatchObject({ autoCorrect: true, spellCheck: false })
  })

  test('iOS keeps enough space for the measured Dynamic Type line and can shrink back', async () => {
    await render(<Input native />)
    const height = () => Object.assign({}, ...input().style.flat(Infinity)).height
    expect(height()).toBe(36)
    await act(async () => input().onInputSize({ nativeEvent: { height: 72 } }))
    expect(height()).toBe(72)
    await act(async () => input().onInputSize({ nativeEvent: { height: 34 } }))
    expect(height()).toBe(36)
    await render(
      <SystemTextField label="Recipient" value="name" onValueChange={vi.fn()} />
    )
    expect(height()).toBe(44)
    await act(async () => input().onInputSize({ nativeEvent: { height: 72 } }))
    expect(height()).toBe(72)
  })
}

function touch(target: Element, type: string, pageY = 40) {
  const event = new Event(type, { bubbles: true })
  target.dispatchEvent(
    Object.assign(event, {
      nativeEvent: { pageX: 10, pageY, touches: type === 'touchend' ? [] : [{}] },
    })
  )
}

function scrollTap(
  target: Element,
  policy?: 'never' | 'always' | 'handled',
  gesture?: 'drag' | 'cancel'
) {
  const scroll = scrollResponder(policy)
  const event = { target, nativeEvent: { touches: [] } }
  touch(target, 'touchstart')
  const claimed =
    scroll._handleStartShouldSetResponderCapture(event) ||
    scroll._handleStartShouldSetResponder(event)
  if (claimed) scroll._handleResponderGrant(event)
  if (gesture === 'cancel') {
    touch(target, 'touchcancel')
    scroll._handleTouchCancel(event)
    return
  }
  if (gesture === 'drag') {
    touch(target, 'touchmove', 100)
    scroll._handleScroll(event)
  }
  touch(target, 'touchend', gesture === 'drag' ? 100 : 40)
  if (claimed) scroll._handleResponderRelease(event)
  scroll._handleTouchEnd(event)
}

test.each(['Input', 'SystemTextField'])(
  '%s dismisses only a tap outside the current system editor',
  async (kind) => {
    const editor = document.createElement('div')
    const outside = document.createElement('div')
    document.body.append(editor, outside)
    const host = vi
      .spyOn(platform, 'getNativeRef')
      .mockReturnValue(Object.assign(editor, bounds))
    const value = 'New name'
    const change = vi.fn()
    const ref = createRef<{ blur(): void }>()
    try {
      await render(
        kind === 'Input' ? (
          <Input native value={value} onChangeText={change} />
        ) : (
          <SystemTextField ref={ref} label="Name" value={value} onValueChange={change} />
        )
      )
      const { stepContext } = input().configuration
      const focus = () => input().onInputFocus?.({ nativeEvent: { stepContext } })
      const blur = () => input().onInputBlur?.({ nativeEvent: { stepContext } })
      await act(async () => {
        focus()
        scrollTap(editor)
        scrollTap(outside, undefined, 'drag')
        scrollTap(outside, undefined, 'cancel')
        scrollTap(outside, 'always')
      })
      expect(platform.blur).not.toHaveBeenCalled()
      const tap = () => scrollTap(outside)
      await act(async () => tap())
      expect(platform.blur).toHaveBeenCalledExactlyOnceWith(stepContext)
      expect(change).not.toHaveBeenCalled()
      expect(input().configuration.value).toBe(value)
      await act(async () => {
        blur()
        tap()
      })
      expect(platform.blur).toHaveBeenCalledOnce()
      if (kind === 'SystemTextField') {
        expect(input().configuration).not.toHaveProperty('ref')
        ref.current!.blur()
        expect(platform.blur).toHaveBeenLastCalledWith(stepContext)
        expect(platform.blur).toHaveBeenCalledTimes(2)
      }
      await act(async () => focus())
      const stale = ref.current
      await render(null)
      platform.blur.mockClear()
      stale?.blur()
      tap()
      Keyboard.dismiss()
      expect(platform.blur).not.toHaveBeenCalled()
      expect(TextInputState.currentlyFocusedInput()).toBeNull()
      expect(TextInputState.isTextInput(editor)).toBe(false)
    } finally {
      host.mockRestore()
      editor.remove()
      outside.remove()
    }
  }
)

test('switching editors during a tap keeps the new keyboard binding active', async () => {
  const first = document.createElement('div')
  const second = document.createElement('div')
  document.body.append(first, second)
  const a = { ...commands(), getNativeRef: () => first }
  const b = { ...commands(), getNativeRef: () => second }
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <SystemTextField label="First" value="A" onValueChange={vi.fn()} />
          <SystemTextField label="Second" value="B" onValueChange={vi.fn()} />
        </ThestralUIProvider>,
        {
          createNodeMock: ({ type, props }) =>
            type === system
              ? (props as { configuration: { label: string } }).configuration.label ===
                'First'
                ? a
                : b
              : null,
        }
      )
    })
    const [one, two] = tree!.root.findAllByType(system as never)
    const old = { nativeEvent: { stepContext: one.props.configuration.stepContext } }
    const current = { nativeEvent: { stepContext: two.props.configuration.stepContext } }
    await act(async () => {
      one.props.onInputFocus(old)
      scrollTap(second)
      expect(a.blur).not.toHaveBeenCalled()
      two.props.onInputFocus(current)
      one.props.onInputBlur(old)
      two.props.onInputBlur(old)
    })
    expect(a.blur).not.toHaveBeenCalled()
    expect(b.blur).not.toHaveBeenCalled()
    expect(TextInputState.currentlyFocusedInput()).toBe(second)
    Keyboard.dismiss()
    expect(a.blur).not.toHaveBeenCalled()
    expect(b.blur).toHaveBeenCalledExactlyOnceWith(current.nativeEvent.stepContext)
  } finally {
    first.remove()
    second.remove()
  }
})

test('Send outside a scroll view and in a handled scroll view keeps the keyboard open', async () => {
  const send = vi.fn()
  const host = vi
    .spyOn(platform, 'getNativeRef')
    .mockReturnValue(Object.assign(document.createElement('div'), bounds))
  try {
    await render(
      <>
        <Input native />
        <Pressable onPress={send}>Send</Pressable>
      </>
    )
    const { stepContext } = input().configuration
    await act(async () => input().onInputFocus({ nativeEvent: { stepContext } }))
    const button = tree!.root.findByType('Pressable' as never).props
    for (const scroll of [null, scrollResponder('handled')]) {
      await act(async () => {
        const event = pressEvent()
        touch(document.body, 'touchstart')
        expect(scroll?._handleStartShouldSetResponderCapture(event)).toBeFalsy()
        expect(button.onStartShouldSetResponder(event)).toBe(true)
        button.onResponderGrant(event)
        touch(document.body, 'touchend')
        button.onResponderRelease(event)
        scroll?._handleTouchEnd(event)
      })
      expect(platform.blur).not.toHaveBeenCalled()
    }
    expect(send).toHaveBeenCalledTimes(2)
    scrollTap(document.body, 'handled')
    expect(platform.blur).toHaveBeenCalledExactlyOnceWith(stepContext)
  } finally {
    host.mockRestore()
  }
})

test.each(['Input', 'SystemTextField'])(
  'Keyboard.dismiss closes the focused %s and releases the renderer binding',
  async (kind) => {
    const original = TextInputState.blurTextInput
    await render(
      kind === 'Input' ? (
        <Input native />
      ) : (
        <SystemTextField label="Name" value="" onValueChange={vi.fn()} />
      )
    )
    const { stepContext } = input().configuration
    const event = { nativeEvent: { stepContext } }
    await act(async () => input().onInputFocus(event))
    Keyboard.dismiss()
    Keyboard.dismiss()
    expect(platform.blur).toHaveBeenCalledExactlyOnceWith(stepContext)
    expect(TextInputState.currentlyFocusedInput()).toBeNull()
    expect(TextInputState.blurTextInput).toBe(original)
    // React Native may focus its own TextInput before the native blur event
    // from the old system editor arrives.
    await act(async () => input().onInputFocus(event))
    const ordinary = { blur: vi.fn() }
    TextInputState.registerInput(ordinary)
    TextInputState.focusInput(ordinary)
    Keyboard.dismiss()
    expect(ordinary.blur).toHaveBeenCalledOnce()
    expect(platform.blur).toHaveBeenCalledOnce()
    TextInputState.unregisterInput(ordinary)
    await act(async () => input().onInputBlur(event))
    expect(TextInputState.blurTextInput).toBe(original)
    await act(async () => input().onInputFocus(event))
    await render(null)
    expect(TextInputState.blurTextInput).toBe(original)
    expect(TextInputState.isTextInput(bounds)).toBe(false)
  }
)
