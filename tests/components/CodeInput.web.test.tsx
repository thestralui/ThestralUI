import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { useState, type ReactNode } from 'react'
import { Field, Form } from 'thestralui'
import { CodeInput } from 'thestralui/code-input'
import { createThestralUI, MessageProvider, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
const edit = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } })

afterEach(cleanup)

test('normalizes mixed digits in RTL and re-arms completion after deletion', () => {
  const change = vi.fn()
  const complete = vi.fn()
  const view = render(
    wrap(
      <CodeInput
        label="رمز التحقق"
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        defaultValue="01"
        onValueChange={change}
        onComplete={complete}
      />
    )
  )
  const input = view.getByRole('textbox', { name: 'رمز التحقق' })
  expect(input).toHaveValue('01')
  expect(input).not.toHaveAttribute('maxlength')
  edit(input, '٠١-۲۳ ४५')
  expect(input).toHaveValue('012345')
  expect(change).toHaveBeenCalledExactlyOnceWith('012345')
  expect(complete).toHaveBeenCalledExactlyOnceWith('012345')
  edit(input, '012-345')
  expect(complete).toHaveBeenCalledTimes(1)
  edit(input, '01234')
  edit(input, '012345')
  expect(complete).toHaveBeenCalledTimes(2)
  edit(input, '012346')
  expect(complete).toHaveBeenLastCalledWith('012346')
  expect(complete).toHaveBeenCalledTimes(3)
})

test('rejects invalid or overlong edits as a whole and uses the nearest translation', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <MessageProvider messages={{ 'code.invalid': 'Invalid entry' }}>
        <MessageProvider messages={{ 'code.invalid': 'Vérifiez le code' }}>
          <CodeInput label="Code" defaultValue="04" length={4} onValueChange={change} />
        </MessageProvider>
      </MessageProvider>
    )
  )
  const input = view.getByRole('textbox')
  for (const invalid of ['04-A2', '04 12-3']) {
    edit(input, invalid)
    expect(input).toHaveValue('04')
    expect(view.getAllByText('Vérifiez le code').length).toBeGreaterThan(0)
  }
  expect(change).not.toHaveBeenCalled()
  edit(input, '04-12')
  expect(view.queryByText('Vérifiez le code')).toBeNull()
  expect(change).toHaveBeenCalledExactlyOnceWith('0412')
})

test('a refused edit never completes or leaks into the submitted value', () => {
  const request = vi.fn()
  const complete = vi.fn()
  const submit = vi.fn()
  const scene = (value: string) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="otp">
          <Field.Item>
            <Field.Label>Security code</Field.Label>
            <CodeInput
              name="inner"
              label="Security code"
              value={value}
              length={4}
              onComplete={complete}
              onValueChange={request}
            />
          </Field.Item>
        </Field>
      </Form>
    )
  const view = render(scene('0123'))
  const input = view.getByRole('textbox', { name: 'Security code' })
  expect(request).not.toHaveBeenCalled()
  edit(input, '0124')
  expect(request).toHaveBeenCalledExactlyOnceWith('0124')
  expect(input).toHaveValue('0123')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ otp: '0123' }, expect.anything())
  view.rerender(scene('0000'))
  expect(input).toHaveValue('0000')
  expect(complete).not.toHaveBeenCalled()
  expect(request).toHaveBeenCalledTimes(1)
})

test('accepts controlled letters, validates required and submits only enabled values', () => {
  const submit = vi.fn()
  const complete = vi.fn()
  function Login() {
    const [code, setCode] = useState('')
    return (
      <Form onSubmit={submit}>
        <Field name="otp">
          <Field.Label>Access code</Field.Label>
          <Field.Description>From your invite</Field.Description>
          <CodeInput
            label="Access code"
            required
            native={['web']}
            alphabet="alphanumeric"
            length={4}
            value={code}
            onValueChange={setCode}
            onComplete={complete}
          />
          <Field.Error />
        </Field>
        <Field name="saved">
          <CodeInput label="Saved" readOnly defaultValue="09" />
        </Field>
        <Field name="unused" disabled>
          <CodeInput label="Unused" required />
        </Field>
      </Form>
    )
  }
  const view = render(wrap(<Login />))
  const form = view.container.querySelector('form')!
  const input = view.getByRole('textbox', { name: 'Access code' })
  expect(view.getByRole('textbox', { name: 'Saved' })).toHaveAttribute('readonly')
  expect(view.getByRole('textbox', { name: 'Unused' })).toBeDisabled()
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  expect(input).toHaveFocus()
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(input).toHaveAccessibleDescription(/From your invite/)
  edit(input, '0a-b४')
  expect(input).toHaveValue('0AB4')
  expect(complete).toHaveBeenCalledExactlyOnceWith('0AB4')
  fireEvent.blur(input)
  expect(input).toHaveAttribute('data-touched')
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { otp: '0AB4', saved: '09' },
    expect.anything()
  )
})

test('a masked editor never announces the digits', () => {
  const view = render(wrap(<CodeInput masked label="PIN" length={4} />))
  const input = view.getByLabelText('PIN')
  expect(input).toHaveAttribute('type', 'password')
  edit(input, '1234')
  expect(input).toHaveValue('1234')
  expect(view.container.textContent).not.toContain('1234')
  expect(input).not.toHaveAccessibleDescription(/1234/)
})
