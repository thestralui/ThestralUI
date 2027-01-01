import '@testing-library/jest-dom'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { useState, createRef, type ComponentRef } from 'react'
import { Field, Form, Input, TextArea } from 'thestralui'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

test('text editors preserve event targets, submit once and recover from disabled', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const focus = vi.fn()
  const scene = (disabled: boolean) => (
    <ThestralUIProvider config={config}>
      <Form onSubmit={submit}>
        <Field name="notes">
          <Field.Item>
            <Field.Label>Notes</Field.Label>
            <Field.Description>Optional</Field.Description>
            <TextArea
              id="note"
              name="inner"
              disabled={disabled}
              defaultValue="first"
              onChangeText={change}
              onFocus={focus}
            />
          </Field.Item>
        </Field>
      </Form>
    </ThestralUIProvider>
  )
  const view = render(scene(true))
  const form = view.container.querySelector('form')!
  const input = view.getByRole('textbox', { name: 'Notes' })
  expect(input).toBeDisabled()
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledWith({}, expect.anything())
  view.rerender(scene(false))
  expect(input).toBeEnabled()
  expect(input).toHaveAccessibleDescription('Optional')
  fireEvent.focus(input)
  expect(focus.mock.calls[0][0].target).toBe(input)
  fireEvent.change(input, { target: { value: 'second' } })
  expect(change).toHaveBeenCalledExactlyOnceWith('second')
  fireEvent.blur(input)
  expect(input).toHaveAttribute('data-touched')
  fireEvent.submit(form)
  expect(submit).toHaveBeenLastCalledWith({ notes: 'second' }, expect.anything())
})

test('a delayed controlled edit clears errors only after acceptance', async () => {
  const editor = createRef<ComponentRef<typeof Input>>()
  const submit = vi.fn()
  function Owner() {
    const [value, setValue] = useState('')
    return (
      <Form onSubmit={submit}>
        <Field name="email">
          <Field.Label>Email</Field.Label>
          <Input
            type="email"
            required
            value={value}
            ref={editor}
            onChangeText={(next) => setTimeout(() => setValue(next), 0)}
          />
          <Field.Error />
        </Field>
      </Form>
    )
  }
  const view = render(
    <ThestralUIProvider config={config}>
      <Owner />
    </ThestralUIProvider>
  )
  const input = view.getByRole('textbox', { name: 'Email' })
  expect(editor.current).toBe(input)
  const form = view.container.querySelector('form')!
  fireEvent.submit(form)
  expect(input).toHaveAttribute('aria-invalid', 'true')
  fireEvent.change(input, { target: { value: 'a@example.org' } })
  expect(input).not.toHaveAttribute('data-dirty')
  await waitFor(() => expect(input).toHaveValue('a@example.org'))
  expect(input).toHaveAttribute('data-dirty')
  expect(input).not.toHaveAttribute('aria-invalid')
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { email: 'a@example.org' },
    expect.anything()
  )
})

test('a refused proposal can be requested again on a later edit', async () => {
  const change = vi.fn()
  const submit = vi.fn()
  const view = render(
    <ThestralUIProvider config={config}>
      <Form onSubmit={submit}>
        <Field name="town">
          <Input value="Leeds" onChangeText={change} />
        </Field>
      </Form>
    </ThestralUIProvider>
  )
  const input = view.getByRole('textbox')
  for (let count = 1; count <= 2; count++) {
    fireEvent.change(input, { target: { value: 'Delhi' } })
    expect(change).toHaveBeenCalledTimes(count)
    expect(input).toHaveValue('Leeds')
    await Promise.resolve()
  }
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ town: 'Leeds' }, expect.anything())
})
