import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { useState, type ReactNode } from 'react'
import { Field, Form } from 'thestralui'
import { createThestralUI, MessageProvider, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

import { Rating } from 'thestralui/rating'

test('reconciles partial values silently and moves in logical order in RTL', () => {
  const request = vi.fn()
  const view = render(
    wrap(
      <MessageProvider messages={{ 'rating.score': '{value} من {max}' }}>
        <Rating
          native={['web']}
          direction="rtl"
          locale="ar-EG-u-nu-arab"
          label="الخدمة"
          defaultValue={2.7}
          step={0.5}
          onValueChange={request}
        />
      </MessageProvider>
    )
  )
  const selected = () => view.getByRole('radio', { checked: true })
  expect(selected()).toHaveAccessibleName('٢٫٥ من ٥')
  expect(request).not.toHaveBeenCalled()
  fireEvent.keyDown(selected(), { key: 'ArrowLeft' })
  expect(selected()).toHaveAccessibleName('٣ من ٥')
  expect(request).toHaveBeenCalledExactlyOnceWith(3)
  fireEvent.keyDown(selected(), { key: 'End' })
  expect(selected()).toHaveAccessibleName('٥ من ٥')
  fireEvent.keyDown(selected(), { key: 'Home' })
  expect(selected()).toHaveAccessibleName('٠٫٥ من ٥')
})

test('declined scores and clears leave the single submitted score unchanged', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="service">
          <Field.Item>
            <Field.Label>Service</Field.Label>
            <Rating label="Service" name="inner" value={4} onValueChange={change} />
          </Field.Item>
        </Field>
        <Field name="ignored" disabled>
          <Rating label="Ignored" required />
        </Field>
        <Field name="saved">
          <Rating label="Saved" readOnly defaultValue={2} />
        </Field>
      </Form>
    )
  )
  fireEvent.click(view.getAllByRole('radio', { name: '2 out of 5' })[0]!)
  fireEvent.click(view.getAllByRole('button', { name: 'Clear rating' })[0]!)
  expect(change.mock.calls).toEqual([[2], [null]])
  expect(view.getByRole('radio', { checked: true })).toHaveAccessibleName('4 out of 5')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { service: 4, saved: 2 },
    expect.anything()
  )
})

test('required focuses the first choice and an accepted half star submits as a number', () => {
  const submit = vi.fn()
  function Review() {
    const [value, setValue] = useState<number | null>(null)
    return (
      <Form onSubmit={submit}>
        <Field name="service">
          <Field.Label>Service</Field.Label>
          <Rating
            label="Service"
            native={false}
            value={value}
            onValueChange={setValue}
            step={0.5}
            required
          />
          <Field.Error />
        </Field>
      </Form>
    )
  }
  const view = render(wrap(<Review />))
  const form = view.container.querySelector('form')!
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  const first = view.getByRole('radio', { name: '0.5 out of 5' })
  expect(first).toHaveFocus()
  fireEvent.click(first)
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ service: 0.5 }, expect.anything())
  fireEvent.click(view.getByRole('button', { name: 'Clear rating' }))
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledTimes(1)
})
