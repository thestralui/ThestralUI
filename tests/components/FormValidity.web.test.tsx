import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  Field,
  useFieldControl,
  useFieldState,
} from '@thestralui/ui/components/forms/field/index'
import { Form } from '@thestralui/ui/components/forms/form/index'
import { useLayoutEffect, useRef } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

function Editor(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { registerControl, ...control } = useFieldControl()
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(
    () =>
      registerControl({
        id: props.id,
        controlRef: ref,
        inputRef: ref,
        required: props.required,
        getValue: () => ref.current?.value,
      }),
    [registerControl, props.id, props.required]
  )
  return (
    <input
      ref={ref}
      {...control.ariaProps}
      onBlur={(e) => control.onBlur(e.currentTarget.value)}
      onChange={(e) => control.onChange(e.currentTarget.value)}
      {...props}
    />
  )
}

function Errors() {
  const state = useFieldState()
  return <output>{JSON.stringify(state.errors)}</output>
}

function scene(children: React.ReactNode) {
  const submit = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <Form onSubmit={submit}>{children}</Form>
    </ThestralUIProvider>
  )
  const form = page.container.querySelector('form')!
  return { ...page, submit, form, send: () => fireEvent.submit(form) }
}

test('a cross-field validator can recover without editing its own control', () => {
  const { send, submit, getByDisplayValue } = scene(
    <>
      <Field name="first">
        <Editor defaultValue="before" />
      </Field>
      <Field
        name="confirmation"
        validate={(value, all) => (value === all.first ? null : 'Mismatch')}
      >
        <Editor defaultValue="after" />
      </Field>
    </>
  )
  send()
  expect(submit).not.toHaveBeenCalled()
  fireEvent.change(getByDisplayValue('before'), { target: { value: 'after' } })
  send()
  expect(submit).toHaveBeenCalledOnce()
})

test('revalidation keeps separate custom errors instead of reading back a DOM string', () => {
  const { send, getByRole } = scene(
    <Field name="email" validate={() => ['One', 'Two']}>
      <Editor />
      <Errors />
    </Field>
  )
  send()
  send()
  expect(getByRole('status').textContent).toBe('["One","Two"]')
})

test('an untouched required control does not mask a later type mismatch', () => {
  const { getAllByRole, container } = scene(
    <Field name="items" validationMode="onBlur">
      <Field.Item>
        <Editor required />
      </Field.Item>
      <Field.Item>
        <Editor type="email" defaultValue="incomplete" />
      </Field.Item>
      <Field.Error match="typeMismatch">Bad email</Field.Error>
    </Field>
  )
  fireEvent.blur(getAllByRole('textbox')[0])
  expect(container.textContent).toContain('Bad email')
})

test('an external custom message stays with its owner after validation and sibling edits', () => {
  const { send, getAllByRole } = scene(
    <Field name="items">
      <Field.Item>
        <Editor />
      </Field.Item>
      <Field.Item>
        <Editor />
      </Field.Item>
    </Field>
  )
  const [a, b] = getAllByRole('textbox') as HTMLInputElement[]
  b.setCustomValidity('External')
  send()
  expect(a.validationMessage).toBe('')
  fireEvent.change(a, { target: { value: 'new' } })
  expect(b.validationMessage).toBe('External')
})

test('a read-only editor remains submittable when barred from constraint validation', () => {
  const { send, submit } = scene(
    <Field name="email">
      <Editor type="email" readOnly defaultValue="incomplete" />
    </Field>
  )
  send()
  expect(submit).toHaveBeenCalledWith({ email: 'incomplete' }, expect.anything())
})

test('failed focus on a hidden error falls through to a visible invalid field', () => {
  const { send, getByDisplayValue } = scene(
    <>
      <Field name="first" invalid>
        <Editor hidden />
      </Field>
      <Field name="second" invalid>
        <Editor defaultValue="visible" />
      </Field>
    </>
  )
  send()
  expect(document.activeElement).toBe(getByDisplayValue('visible'))
})

test('a submit intercepted before React cannot lend its trigger to the next submission', () => {
  const { form, submit, send, getByText } = scene(<Form.Trigger>Send</Form.Trigger>)
  form.addEventListener(
    'submit',
    (e) => {
      e.preventDefault()
      e.stopPropagation()
    },
    { once: true }
  )
  act(() => getByText('Send').click())
  send()
  expect(submit).toHaveBeenCalledTimes(1)
  expect(submit.mock.calls[0][1].reason).toBe('submit')
})

test('a deferred server response can return focus from the trigger but never from another editor', () => {
  const build = (error?: string) => (
    <ThestralUIProvider config={config}>
      <Form onSubmit={() => {}} errors={error ? { email: error } : {}}>
        <Field name="email">
          <Editor id="email" />
        </Field>
        <input id="other" />
        <Form.Trigger>Save</Form.Trigger>
      </Form>
    </ThestralUIProvider>
  )
  const page = render(build())
  const trigger = page.getByText('Save')
  const first = page.container.querySelector('#email')!
  const next = page.container.querySelector<HTMLInputElement>('#other')!
  act(() => {
    trigger.focus()
    trigger.click()
  })
  page.rerender(build('Unavailable'))
  expect(document.activeElement).toBe(first)
  page.rerender(build())
  act(() => {
    trigger.focus()
    trigger.click()
    next.focus()
  })
  page.rerender(build('Another response'))
  expect(document.activeElement).toBe(next)
})
test('a reset clears form validation and history after restoring the DOM value, unless cancelled', async () => {
  function Status() {
    const state = useFieldState()
    return (
      <output>
        {JSON.stringify([
          state.value,
          state.dirty,
          state.touched,
          state.valid,
          state.errors,
        ])}
      </output>
    )
  }
  const { form, getByRole, send, submit } = scene(
    <Field name="answer" validate={(v) => (v === 'correct' ? null : 'Wrong answer')}>
      <Editor defaultValue="correct" />
      <Status />
    </Field>
  )
  const input = form.querySelector('input')!
  fireEvent.change(input, { target: { value: 'wrong' } })
  fireEvent.blur(input)
  send()
  expect(input.validationMessage).toBe('Wrong answer')
  form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
  await act(async () => form.reset())
  expect(input.validationMessage).toBe('Wrong answer')
  await act(async () => form.reset())
  expect(input.validationMessage).toBe('')
  expect(JSON.parse(getByRole('status').textContent!)).toEqual([
    'correct',
    false,
    false,
    null,
    [],
  ])
  send()
  expect(submit).toHaveBeenCalledWith({ answer: 'correct' }, expect.anything())
})
test('a disabled or reassigned editor cannot contribute its cached value or block submission', () => {
  const validate = vi.fn(() => 'Should be excluded')
  const { form, send, submit } = scene(
    <fieldset>
      <Field name="answer" validate={validate}>
        <Editor defaultValue="draft" />
      </Field>
    </fieldset>
  )
  const group = form.querySelector('fieldset')!
  group.disabled = true
  send()
  group.disabled = false
  form.querySelector('input')!.setAttribute('form', 'elsewhere')
  send()
  expect(validate).not.toHaveBeenCalled()
  expect(submit.mock.calls.map(([record]) => Object.keys(record))).toEqual([[], []])
})
test('a root label targets the first editor when all controls belong to items', () => {
  const { getByText, getAllByRole } = scene(
    <Field name="answer">
      <Field.Label>Answer</Field.Label>
      <Field.Item>
        <Editor />
      </Field.Item>
      <Field.Item>
        <Editor />
      </Field.Item>
    </Field>
  )
  const caption = getByText('Answer')
  expect(caption).toBeInstanceOf(HTMLLabelElement)
  expect((caption as HTMLLabelElement).control).toBe(getAllByRole('textbox')[0])
})

test('sibling editors keep distinct stable IDs and the caption points to the first', () => {
  const { getByText, getAllByRole } = scene(
    <Field name="answer">
      <Field.Label>Answer</Field.Label>
      <Editor />
      <Editor />
    </Field>
  )
  const [first, last] = getAllByRole('textbox')
  expect(first.id).toBeTruthy()
  expect(first.id).not.toBe(last.id)
  expect(getByText('Answer').getAttribute('for')).toBe(first.id)
})
