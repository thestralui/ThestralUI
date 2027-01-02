import '@testing-library/jest-dom'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { createRef, useState, type ComponentRef } from 'react'
import { Field, Form, Input } from 'thestralui'
import { NumberField } from 'thestralui/number-field'
import { AdornedInput, useFieldEditor } from 'thestralui/unstyled'
import { afterEach, expect, test, vi } from 'vitest'
import { wrap } from './controlFixture'

afterEach(cleanup)

test('showing a password preserves the editor ref, selection and autofill hint', () => {
  const editor = createRef<ComponentRef<typeof Input>>()
  const submit = vi.fn()
  function Password() {
    const [shown, setShown] = useState(false)
    return (
      <form onSubmit={submit}>
        <Input
          ref={editor}
          aria-label="Password"
          type={shown ? 'text' : 'password'}
          autoComplete="current-password"
          defaultValue="sample"
          action={{
            label: shown ? 'Hide password' : 'Show password',
            onPress: () => setShown((current) => !current),
          }}
        />
      </form>
    )
  }
  const view = render(wrap(<Password />))
  const input = view.getByLabelText('Password') as HTMLInputElement
  expect(editor.current).toBe(input)
  expect(input).toHaveAttribute('type', 'password')
  act(() => input.focus())
  input.setSelectionRange(1, 4)
  fireEvent.click(view.getByRole('button', { name: 'Show password' }))
  expect(view.getByLabelText('Password')).toBe(input)
  expect(editor.current).toBe(input)
  expect(input).toHaveAttribute('type', 'text')
  expect(input).toHaveAttribute('autocomplete', 'current-password')
  expect(input).toHaveValue('sample')
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 4])
  fireEvent.click(view.getByRole('button', { name: 'Hide password' }))
  expect(input).toHaveAttribute('type', 'password')
  expect(submit).not.toHaveBeenCalled()
})

test('decorations stay out of typed Form values, including a refused edit', () => {
  const submit = vi.fn()
  const request = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="distance">
          <Field.Item>
            <Field.Label>Distance in kilometres</Field.Label>
            <Input prefix="About" suffix="km" value="012" onChangeText={request} />
          </Field.Item>
        </Field>
        <Field name="duration">
          <NumberField
            label="المدة بالدقائق"
            direction="rtl"
            locale="ar-EG-u-nu-arab"
            prefix="نحو"
            suffix="دقيقة"
            min="0"
          />
        </Field>
      </Form>
    )
  )
  const distance = view.getByRole('textbox', { name: 'Distance in kilometres' })
  expect(distance).not.toHaveAttribute('prefix')
  expect(distance).not.toHaveAttribute('suffix')
  for (const unit of ['About', 'km', 'نحو', 'دقيقة']) {
    expect(view.getByText(unit).closest('[aria-hidden="true"]')).toBeTruthy()
  }
  fireEvent.change(distance, { target: { value: '013' } })
  expect(request).toHaveBeenCalledExactlyOnceWith('013')
  expect(distance).toHaveValue('012')
  const duration = view.getByRole('textbox', { name: 'المدة بالدقائق' })
  act(() => duration.focus())
  fireEvent.change(duration, { target: { value: '٣٠٫٥' } })
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { distance: '012', duration: '30.5' },
    expect.anything()
  )
})

test('disabled fields and individually disabled actions cannot invoke the action', () => {
  const press = vi.fn()
  const scene = (disabled: boolean) =>
    wrap(
      <>
        <Field name="owner" disabled={disabled}>
          <Input
            aria-label="Owner"
            defaultValue="Guide"
            action={{ label: 'Reset', onPress: press }}
          />
        </Field>
        <Input
          aria-label="Route"
          action={{ label: 'Clear', onPress: press, disabled: true }}
        />
      </>
    )
  const view = render(scene(true))
  expect(view.getByRole('textbox', { name: 'Owner' })).toBeDisabled()
  fireEvent.click(view.getByRole('button', { name: 'Reset' }))
  fireEvent.click(view.getByRole('button', { name: 'Clear' }))
  expect(press).not.toHaveBeenCalled()
  view.rerender(scene(false))
  fireEvent.click(view.getByRole('button', { name: 'Reset' }))
  expect(press).toHaveBeenCalledTimes(1)
})

test('a registry input registers the decorated editor once and submits only its value', () => {
  const submit = vi.fn()
  function Distance() {
    return useFieldEditor(
      <AdornedInput aria-label="Distance" prefix="About" suffix="km" defaultValue="12" />
    )
  }
  const view = render(
    wrap(
      <Form<{ distance: string }> onSubmit={submit}>
        <Field name="distance">
          <Field.Label>Distance</Field.Label>
          <Distance />
        </Field>
        <Form.Trigger>Save</Form.Trigger>
      </Form>
    )
  )
  const editor = view.getByRole('textbox', { name: 'Distance' })
  fireEvent.change(editor, { target: { value: '13' } })
  fireEvent.click(view.getByText('Save'))
  expect(submit).toHaveBeenCalledTimes(1)
  expect(submit.mock.calls[0][0]).toEqual({ distance: '13' })
})
