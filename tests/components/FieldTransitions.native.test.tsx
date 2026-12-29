import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  Field,
  useFieldControl,
  useFieldState,
  type FieldControlRegistration,
} from '@thestralui/ui/components/forms/field/index'
import { registerFocusable } from 'thestralui/unstyled'
import { Form, useFormContext } from '@thestralui/ui/components/forms/form/index'
import { Component, createRef, useLayoutEffect, useRef, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const announce = vi.hoisted(() => vi.fn())
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  AccessibilityInfo: { announceForAccessibility: announce },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const controls = new Map<string, ReturnType<typeof useFieldControl>>()
const states = new Map<string, ReturnType<typeof useFieldState>>()
const submit = vi.fn()
let trigger: ReturnType<typeof useFormContext>['onSubmit']
let tree: ReactTestRenderer | undefined
function Editor({
  id = 'answer',
  value,
  name,
  required,
  disabled,
  focus,
  registerFocus = true,
  automaticID = false,
}: Omit<FieldControlRegistration, 'controlRef'> & {
  focus?: () => void
  registerFocus?: boolean
  automaticID?: boolean
}) {
  const control = useFieldControl()
  const state = useFieldState()
  const { registerControl } = control
  const { onSubmit } = useFormContext()
  const ref = useRef({ focus })
  const rules = useRef({ required, disabled })
  useLayoutEffect(() => {
    ref.current.focus = focus
    rules.current = { required, disabled }
  }, [focus, required, disabled])
  useLayoutEffect(
    () =>
      registerControl({
        id: automaticID ? undefined : id,
        name,
        controlRef: ref,
        value,
        get required() {
          return rules.current.required
        },
        get disabled() {
          return rules.current.disabled
        },
      }),
    [registerControl, id, name, value, automaticID]
  )
  useLayoutEffect(() => {
    if (registerFocus && focus) return registerFocusable(id, { focus })
  }, [registerFocus, focus, id])
  useLayoutEffect(() => {
    controls.set(id, control)
    states.set(id, state)
    trigger = onSubmit
  })
  return null
}
function control(id = 'answer') {
  return controls.get(id)!
}
function state(id = 'answer') {
  return states.get(id)!
}
async function mount(children: ReactNode) {
  const app = <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
}
async function send() {
  await act(async () => {
    trigger!()
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  controls.clear()
  states.clear()
  vi.useRealTimers()
  vi.clearAllMocks()
})

test('native editor event arguments never replace the registered field id', async () => {
  await mount(
    <Form onSubmit={submit}>
      <Field name="answer">
        <Editor value="" />
      </Field>
    </Form>
  )
  // A native editor can bind the field callbacks directly. Its focus event
  // and optional change details belong to the editor, not the association.
  type EditorEvent = { nativeEvent: { target: number } }
  const onFocus: (event: EditorEvent) => void = control().onFocus
  const onChange: (text: string, event: EditorEvent) => void = control().onChange
  const onBlur: (text: string, event: EditorEvent) => void = control().onBlur
  await act(async () => onFocus({ nativeEvent: { target: 7 } }))
  expect(state().focused).toBe(true)
  await act(async () => onChange('Paris', { nativeEvent: { target: 7 } }))
  await act(async () => onBlur('Paris', { nativeEvent: { target: 7 } }))
  expect(state()).toMatchObject({ focused: false, touched: true, dirty: true })
  await send()
  expect(submit.mock.calls[0][0]).toEqual({ answer: 'Paris' })
})

test('blur-only edits update filled and dirty and submit the committed value', async () => {
  await mount(
    <Form onSubmit={submit}>
      <Field name="answer">
        <Editor value="" />
      </Field>
    </Form>
  )
  await act(async () => control().onBlur('Paris'))
  expect(state()).toMatchObject({ dirty: true, filled: true, touched: true })
  await send()
  expect(submit.mock.calls[0][0]).toEqual({ answer: 'Paris' })
})

test('a blur-only edit clears its server error', async () => {
  await mount(
    <Form errors={{ answer: 'Invalid' }}>
      <Field name="answer">
        <Editor value="" />
      </Field>
    </Form>
  )
  await act(async () => control().onBlur('Paris'))
  expect(state().errors).toEqual([])
})

test('changing the validation policy cancels queued changes', async () => {
  vi.useFakeTimers()
  const validate = vi.fn(() => null)
  const app = (delay: number) => (
    <Field validate={validate} validationMode="onChange" validationDebounceTime={delay}>
      <Editor />
    </Field>
  )
  await mount(app(20))
  await act(async () => control().onChange('Paris'))
  await mount(app(100))
  await act(async () => {
    vi.advanceTimersByTime(30)
  })
  expect(validate).not.toHaveBeenCalled()
})

test('group required validation focuses the editor missing its value', async () => {
  const first = vi.fn(),
    last = vi.fn()
  await mount(
    <Form>
      <Field>
        <Field.Item>
          <Editor id="first" focus={first} value="a" />
        </Field.Item>
        <Field.Item>
          <Editor id="last" focus={last} required value="" />
        </Field.Item>
      </Field>
    </Form>
  )
  await send()
  expect(last).toHaveBeenCalledOnce()
  expect(first).not.toHaveBeenCalled()
})

test('a pristine missing value stays unvalidated on blur', async () => {
  await mount(
    <Field validationMode="onBlur">
      <Editor required value="" />
    </Field>
  )
  await act(async () => control().onBlur())
  expect(state().valid).toBeNull()
  expect(state().errors).toEqual([])
})

test('resubmission in the change event sees the cleared server error', async () => {
  await mount(
    <Form errors={{ answer: 'Invalid' }} onSubmit={submit}>
      <Field name="answer">
        <Editor />
      </Field>
    </Form>
  )
  await act(async () => {
    control().onChange('Paris')
    trigger!()
  })
  expect(submit).toHaveBeenCalledOnce()
})

test('empty server messages do not block submit', async () => {
  await mount(
    <Form errors={{ answer: ['', ''] }} onSubmit={submit}>
      <Field name="answer">
        <Editor />
      </Field>
    </Form>
  )
  await send()
  expect(submit).toHaveBeenCalledOnce()
  expect(state().errors).toEqual([])
})

test('parent layout validation includes newly mounted fields', async () => {
  const actions = createRef<Form.Actions>()
  const validate = vi.fn(() => null)
  function Screen() {
    useLayoutEffect(() => {
      actions.current!.validate()
    }, [])
    return (
      <Form actionsRef={actions}>
        <Field validate={validate}>
          <Editor />
        </Field>
      </Form>
    )
  }
  await mount(<Screen />)
  expect(validate).toHaveBeenCalledOnce()
})

test('clearing an invalid field waits for the configured blur boundary', async () => {
  await mount(
    <Field validationMode="onBlur" validate={() => 'Invalid'}>
      <Editor required value="start" />
    </Field>
  )
  await act(async () => control().onBlur())
  await act(async () => control().onChange(''))
  expect(state().valid).toBeNull()
  expect(state().errors).toEqual([])
})

test('disabled notifications survive a peer registering and leaving', async () => {
  const scene = (second: boolean) => (
    <Form onSubmit={submit}>
      <Field name="answer">
        <Editor value="first" />
        {second && (
          <Field.Item>
            <Editor id="peer" value="second" />
          </Field.Item>
        )}
      </Field>
    </Form>
  )
  await mount(scene(false))
  await act(async () => control().onDisabledChange(true))
  await mount(scene(true))
  await send()
  expect(submit.mock.calls[0][0]).toEqual({ answer: 'second' })
  await mount(scene(false))
  expect(state().disabled).toBe(true)
})

test('disabled fields hide external invalidity from consumers', async () => {
  await mount(
    <Form errors={{ answer: 'Invalid' }}>
      <Field name="answer" disabled>
        <Editor />
      </Field>
    </Form>
  )
  expect(state()).toMatchObject({ valid: null, errors: [], error: '' })
})

test('description text changes preserve the spoken order', async () => {
  const app = (text: string) => (
    <Field>
      <Field.Description>{text}</Field.Description>
      <Field.Description>Second</Field.Description>
      <Editor />
    </Field>
  )
  await mount(app('Old'))
  await mount(app('First'))
  expect(control().ariaProps.accessibilityHint).toBe('First Second')
})

test('editing an invalid answer returns to unvalidated until blur', async () => {
  await mount(
    <Field validationMode="onBlur" validate={() => 'Invalid'}>
      <Editor value="start" />
    </Field>
  )
  await act(async () => control().onBlur())
  await act(async () => control().onChange('new'))
  expect(state().valid).toBeNull()
})

test('external invalidity overrides both success flags and messages', async () => {
  const app = (invalid: boolean) => (
    <Field validationMode="onBlur" invalid={invalid}>
      <Editor />
      <Field.Error match="valid">Success</Field.Error>
    </Field>
  )
  await mount(app(false))
  await act(async () => control().onBlur())
  expect(state().validity.valid).toBe(true)
  await mount(app(true))
  expect(state().validity.valid).toBe(false)
  expect(JSON.stringify(tree!.toJSON())).not.toContain('Success')
})

test('match false suppresses the error even when invalid', async () => {
  await mount(
    <Field invalid>
      <Field.Error match={false}>Hidden error</Field.Error>
    </Field>
  )
  expect(JSON.stringify(tree!.toJSON())).not.toContain('Hidden error')
})

test('prototype names are ordinary fields without inherited server errors', async () => {
  await mount(
    <Form onSubmit={submit}>
      <Field name="constructor">
        <Editor value="ok" />
      </Field>
    </Form>
  )
  await send()
  expect(submit).toHaveBeenCalledOnce()
  expect(state().errors).toEqual([])
})

test('new field errors are announced once as they appear', async () => {
  const app = (invalid: boolean) => (
    <Field invalid={invalid}>
      <Field.Error>Invalid city</Field.Error>
    </Field>
  )
  await mount(app(false))
  await mount(app(true))
  await mount(app(true))
  expect(announce).toHaveBeenCalledExactlyOnceWith('Invalid city')
})

test('changing record name resets initial value, dirty, touched and validity', async () => {
  const app = (name: string) => (
    <Field name={name} validationMode="onBlur" validate={() => 'Invalid'}>
      <Editor value={name} />
    </Field>
  )
  await mount(app('a'))
  await act(async () => {
    control().onChange('new')
    control().onBlur()
  })
  await mount(app('b'))
  expect(state()).toMatchObject({ value: 'b', dirty: false, touched: false, valid: null })
  await act(async () => control().onChange('b'))
  expect(state().dirty).toBe(false)
})

test('equivalent server messages stay cleared on parent rerender', async () => {
  const app = () => (
    <Form errors={{ answer: ['Error'] }}>
      <Field name="answer">
        <Editor />
      </Field>
    </Form>
  )
  await mount(app())
  await act(async () => control().onChange('ok'))
  await mount(app())
  expect(state().errors).toEqual([])
})

test('a new submission can return the same server error after an edit', async () => {
  const focus = vi.fn()
  let finish!: () => void
  const save = () =>
    new Promise<void>((resolve) => {
      finish = resolve
    })
  const app = () => (
    <Form onSubmit={save} errors={{ answer: ['Already taken'] }}>
      <Field name="answer">
        <Editor focus={focus} />
      </Field>
    </Form>
  )
  await mount(app())
  await act(async () => control().onChange('another name'))
  expect(state().errors).toEqual([])
  await send()
  await mount(app())
  await act(async () => finish())
  expect(state().errors).toEqual(['Already taken'])
  expect(focus).toHaveBeenCalledOnce()
})

test('required is read live from the registration', async () => {
  const app = (required: boolean) => (
    <Form onSubmit={submit}>
      <Field>
        <Editor required={required} value="" />
      </Field>
    </Form>
  )
  await mount(app(false))
  await mount(app(true))
  await send()
  expect(submit).not.toHaveBeenCalled()
  expect(state().validity.valueMissing).toBe(true)
})

test('restoring equivalent selection contents clears dirty', async () => {
  await mount(
    <Field>
      <Editor value={['a', 'b']} />
    </Field>
  )
  await act(async () => control().onChange(['a']))
  await act(async () => control().onChange(['a', 'b']))
  expect(state().dirty).toBe(false)
})

test('server error focus skips a newly disabled validation target', async () => {
  const first = vi.fn(),
    last = vi.fn()
  let finish!: () => void
  const save = () =>
    new Promise<void>((resolve) => {
      finish = resolve
    })
  const app = (disabled: boolean) => (
    <Form onSubmit={save} errors={disabled ? { group: 'Invalid' } : undefined}>
      <Field name="group">
        <Field.Item disabled={disabled}>
          <Editor id="first" focus={first} value="a" />
        </Field.Item>
        <Field.Item>
          <Editor id="last" focus={last} value="b" />
        </Field.Item>
      </Field>
    </Form>
  )
  await mount(app(false))
  await send()
  await mount(app(true))
  expect(last).toHaveBeenCalledOnce()
  expect(first).not.toHaveBeenCalled()
  finish()
})

test('a completed submit does not take focus on unrelated future errors', async () => {
  const focus = vi.fn()
  const app = (error: boolean) => (
    <Form onSubmit={submit} errors={error ? { answer: 'Invalid' } : undefined}>
      <Field name="answer">
        <Editor focus={focus} />
      </Field>
    </Form>
  )
  await mount(app(false))
  await send()
  await mount(app(true))
  expect(focus).not.toHaveBeenCalled()
})

test('server error focus ignores unrelated local invalidity', async () => {
  const first = vi.fn(),
    last = vi.fn()
  let finish!: () => void
  const save = () =>
    new Promise<void>((resolve) => {
      finish = resolve
    })
  const app = (error: boolean) => (
    <Form onSubmit={save} errors={error ? { last: 'Invalid' } : undefined}>
      <Field name="first" invalid={error}>
        <Editor id="first" focus={first} />
      </Field>
      <Field name="last">
        <Editor id="last" focus={last} />
      </Field>
    </Form>
  )
  await mount(app(false))
  await send()
  await mount(app(true))
  expect(last).toHaveBeenCalledOnce()
  expect(first).not.toHaveBeenCalled()
  finish()
})

test('submitting a field named __proto__ retains its value as an own property', async () => {
  await mount(
    <Form errors={Object.create(null)} onSubmit={submit}>
      <Field name="__proto__">
        <Editor value="ok" />
      </Field>
    </Form>
  )
  await send()
  const values = submit.mock.calls[0][0]
  expect(Object.hasOwn(values, '__proto__')).toBe(true)
  expect(values.__proto__).toBe('ok')
})

test('a disabled item cannot replace the eligible editor name, value or filled flag', async () => {
  await mount(
    <Form onSubmit={submit}>
      <Field>
        <Field.Item>
          <Editor id="a" name="city" value="Paris" />
        </Field.Item>
        <Field.Item disabled>
          <Editor id="b" name="wrong" value="" />
        </Field.Item>
      </Field>
    </Form>
  )
  expect(state('a')).toMatchObject({ value: 'Paris', name: 'city', filled: true })
  await send()
  expect(submit.mock.calls[0][0]).toEqual({ city: 'Paris' })
})

test('a nested Field starts a new item-disabled boundary', async () => {
  await mount(
    <Field>
      <Field.Item disabled>
        <Field invalid>
          <Field.Error>Inner problem</Field.Error>
          <Editor />
        </Field>
      </Field.Item>
    </Field>
  )
  expect(JSON.stringify(tree!.toJSON())).toContain('Inner problem')
})

test('child disabled notifications disable only the owning item and its label', async () => {
  await mount(
    <Form onSubmit={submit}>
      <Field name="choice">
        <Field.Item>
          <Field.Label testID="choice-label">Choice</Field.Label>
          <Editor id="a" required value="" />
        </Field.Item>
        <Field.Item>
          <Editor id="b" value="other" />
        </Field.Item>
      </Field>
    </Form>
  )
  await act(async () => control('a').onDisabledChange(true))
  expect(control('a').disabled).toBe(true)
  expect(control('b').disabled).toBe(false)
  expect(
    tree!.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'choice-label'
    ).props.accessibilityState.disabled
  ).toBe(true)
  await send()
  expect(submit.mock.calls[0][0]).toEqual({ choice: 'other' })
})

test('disabled fields skip validators and drop pending results before re-enable', async () => {
  let finish!: (error: string) => void
  const validate = vi.fn(
    () =>
      new Promise<string>((resolve) => {
        finish = resolve
      })
  )
  const app = (disabled: boolean) => (
    <Form>
      <Field disabled={disabled} validate={validate}>
        <Editor value="abc" />
      </Field>
    </Form>
  )
  await mount(app(false))
  await send()
  await mount(app(true))
  await send()
  expect(validate).toHaveBeenCalledOnce()
  await act(async () => finish('stale'))
  await mount(app(false))
  expect(state().errors).toEqual([])
})

test('a pending validation cannot publish after replacing the rule', async () => {
  let finish!: (error: string) => void
  const validate = () =>
    new Promise<string>((resolve) => {
      finish = resolve
    })
  const app = (rule: typeof validate | (() => null)) => (
    <Form>
      <Field validate={rule}>
        <Editor value="abc" />
      </Field>
    </Form>
  )
  await mount(app(validate))
  await send()
  await mount(app(() => null))
  await act(async () => finish('stale'))
  expect(state().errors).toEqual([])
})

test('nested items inherit disabled ancestors', async () => {
  await mount(
    <Field>
      <Field.Item disabled>
        <Field.Item>
          <Editor />
        </Field.Item>
      </Field.Item>
      <Field.Item>
        <Editor id="peer" />
      </Field.Item>
    </Field>
  )
  expect(control().disabled).toBe(true)
})

test('a missing focus registration falls back to the native control ref', async () => {
  const focus = vi.fn()
  await mount(
    <Form>
      <Field>
        <Editor required value="" focus={focus} registerFocus={false} />
      </Field>
    </Form>
  )
  await send()
  expect(focus).toHaveBeenCalledOnce()
})

test('an empty pending response leaves focus for the returned errors', async () => {
  const focus = vi.fn()
  let finish!: () => void
  const save = () =>
    new Promise<void>((resolve) => {
      finish = resolve
    })
  const app = (errors?: Form.Errors) => (
    <Form onSubmit={save} errors={errors}>
      <Field name="answer">
        <Editor focus={focus} />
      </Field>
    </Form>
  )
  await mount(app())
  await send()
  await mount(app({}))
  await mount(app({ answer: 'Invalid' }))
  expect(focus).toHaveBeenCalledOnce()
  finish()
})

test('label activation focuses its local editor without a separate registry entry', async () => {
  const focus = vi.fn()
  await mount(
    <Field>
      <Field.Label testID="caption">City</Field.Label>
      <Editor focus={focus} registerFocus={false} />
    </Field>
  )
  const label = tree!.root
    .findAll(
      (node) =>
        node.props.testID === 'caption' && typeof node.props.onPress === 'function'
    )
    .at(-1)!
  await act(async () => label.props.onPress({}))
  expect(focus).toHaveBeenCalledOnce()
})

test('changing a validator preserves first-invalid order', async () => {
  const first = vi.fn(),
    last = vi.fn()
  const app = () => (
    <Form>
      <Field validate={() => 'Error'}>
        <Editor id="first" focus={first} />
      </Field>
      <Field>
        <Editor id="last" focus={last} required value="" />
      </Field>
    </Form>
  )
  await mount(app())
  await mount(app())
  await send()
  expect(first).toHaveBeenCalledOnce()
  expect(last).not.toHaveBeenCalled()
})

test('rejected field validators report the error and block submission', async () => {
  await mount(
    <Form onSubmit={submit}>
      <Field
        validate={async () => {
          throw new Error('Service unavailable')
        }}
      >
        <Editor />
      </Field>
    </Form>
  )
  await send()
  expect(state().valid).toBe(false)
  expect(state().error).toBe('Service unavailable')
  expect(submit).not.toHaveBeenCalled()
})

test('function-valued data remains opaque during registration, change and blur', async () => {
  const initial = vi.fn(),
    updated = vi.fn()
  await mount(
    <Field validationMode="onBlur">
      <Editor value={initial} />
    </Field>
  )
  await act(async () => {
    control().onChange(updated)
    control().onBlur()
  })
  expect(initial).not.toHaveBeenCalled()
  expect(updated).not.toHaveBeenCalled()
  expect(state().value).toBe(updated)
})

test('replacing an explicit editor uses a fresh default ID', async () => {
  const app = (first: boolean) => (
    <Field>
      <Editor
        key={String(first)}
        automaticID={!first}
        id={first ? 'explicit' : 'replacement'}
      />
    </Field>
  )
  await mount(app(true))
  await mount(app(false))
  expect(control('replacement').ariaProps.id).not.toBe('explicit')
})

test('multiple native Field labels contribute to one accessible name', async () => {
  await mount(
    <Field>
      <Field.Label>Billing</Field.Label>
      <Field.Label>City</Field.Label>
      <Editor />
    </Field>
  )
  expect(control().ariaProps.accessibilityLabel).toBe('Billing City')
})

test('repeated names validate every member and preserve each submitted value', async () => {
  const actions = createRef<Form.Actions>()
  const first = vi.fn(() => null),
    last = vi.fn(() => null)
  await mount(
    <Form actionsRef={actions} onSubmit={submit}>
      <Field name="street" validate={first}>
        <Editor id="first" value="North" />
      </Field>
      <Field name="street" validate={last}>
        <Editor id="last" value="South" />
      </Field>
    </Form>
  )
  await act(async () => actions.current!.validate('street'))
  expect(first).toHaveBeenCalledOnce()
  expect(last).toHaveBeenCalledOnce()
  await send()
  expect(submit.mock.calls[0][0]).toEqual({ street: ['North', 'South'] })
})

test('async submit rejections are reported to the rendering boundary', async () => {
  const error = new Error('Submit failed')
  const caught = vi.fn()
  class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false }
    static getDerivedStateFromError() {
      return { failed: true }
    }
    componentDidCatch(reason: unknown) {
      caught(reason)
    }
    render() {
      return this.state.failed ? null : this.props.children
    }
  }
  await mount(
    <Boundary>
      <Form
        onSubmit={async () => {
          throw error
        }}
      >
        <Field>
          <Editor />
        </Field>
      </Form>
    </Boundary>
  )
  await send()
  expect(caught).toHaveBeenCalledExactlyOnceWith(error)
})

test('native fields report invalidity even without an authored error', async () => {
  await mount(
    <Field invalid>
      <Editor />
    </Field>
  )
  expect(control().ariaProps['aria-invalid']).toBe(true)
})

test('accessibility extraction leaves one-shot children available for rendering', async () => {
  function* label() {
    yield 'Order reference'
  }
  await mount(
    <Field>
      <Field.Label>{label()}</Field.Label>
      <Editor />
    </Field>
  )
  expect(JSON.stringify(tree!.toJSON())).toContain('Order reference')
})

test('native trigger honors an explicitly supplied accessibility role', async () => {
  await mount(
    <Form>
      <Form.Trigger testID="go" accessibilityRole="link" />
    </Form>
  )
  const host = tree!.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'go'
  )
  expect(host.props.role ?? host.props.accessibilityRole).toBe('link')
})

test('clearing an editor respects the change debounce and supersedes its draft', async () => {
  vi.useFakeTimers()
  const validate = vi.fn(() => null)
  await mount(
    <Field validate={validate} validationMode="onChange" validationDebounceTime={30}>
      <Editor value="first" />
    </Field>
  )
  await act(async () => control().onChange('last'))
  await act(async () => control().onChange(''))
  await act(async () => {
    vi.advanceTimersByTime(29)
  })
  expect(validate).not.toHaveBeenCalled()
  await act(async () => {
    vi.advanceTimersByTime(1)
  })
  expect(validate).toHaveBeenCalledOnce()
  expect(validate.mock.calls[0]).toContain('')
})

test('disabled field labels keep the supplied accessibility flags', async () => {
  await mount(
    <Field disabled>
      <Field.Label testID="status" accessibilityState={{ busy: true, selected: true }}>
        Team
      </Field.Label>
      <Editor />
    </Field>
  )
  const label = tree!.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'status'
  )
  expect(label.props.accessibilityState).toMatchObject({
    busy: true,
    selected: true,
    disabled: true,
  })
})

test('native labels and help text include bigint values before measurement', async () => {
  await mount(
    <Field>
      <Field.Label>{42n}</Field.Label>
      <Field.Description>{0n}</Field.Description>
      <Editor />
    </Field>
  )
  expect(control().ariaProps).toMatchObject({
    accessibilityLabel: '42',
    accessibilityHint: '0',
  })
})

test('native label fragments preserve words and authored whitespace before measurement', async () => {
  await mount(
    <Field>
      <Field.Label>
        Pass{<>word</>} {2}
        {4}
      </Field.Label>
      <Field.Description>
        Cost ${12}
        {'.50'}
      </Field.Description>
      <Editor />
    </Field>
  )
  expect(control().ariaProps).toMatchObject({
    accessibilityLabel: 'Password 24',
    accessibilityHint: 'Cost $12.50',
  })
})
