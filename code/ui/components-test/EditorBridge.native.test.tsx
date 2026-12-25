import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Field } from '@thestralui/field'
import { focusFocusable } from '@thestralui/focusable'
import { Form, useFormContext } from '@thestralui/form'
import { Input } from '@thestralui/input'
import { useLayoutEffect } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { SystemTextField } from '../glass/src/SystemTextField.native'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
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
