import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { Field, Form } from 'thestralui'
import { BoundInput } from 'thestralui/bound-input'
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
            <BoundInput
              id="note"
              name="inner"
              multiline
              disabled={disabled}
              defaultValue="first"
              onValueChange={change}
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
