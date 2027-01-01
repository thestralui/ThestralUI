import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { Field, Form } from 'thestralui'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { Calendar } from 'thestralui/calendar'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

test('moves across New Year in RTL and submits one local noon', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="visit">
          <Field.Item>
            <Calendar
              label="Arrival"
              testID="arrival"
              direction="rtl"
              locale="ar-EG-u-nu-arab"
              defaultValue={new Date(2024, 11, 31, 23)}
              onValueChange={change}
            />
          </Field.Item>
        </Field>
      </Form>
    )
  )
  const last = view.getByTestId('arrival-2024-12-31')
  expect(last).toHaveTextContent('٣١')
  fireEvent.keyDown(last, { key: 'ArrowLeft' })
  const next = view.getByTestId('arrival-2025-01-01')
  expect(next).toHaveFocus()
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(next)
  const noon = new Date(2025, 0, 1, 12)
  expect(change).toHaveBeenCalledExactlyOnceWith(noon)
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ visit: noon }, expect.anything())
})
test('a declined day leaves the selection empty and status blocks edits', () => {
  const change = vi.fn()
  const scene = (state: { loading?: boolean; error?: string; readOnly?: boolean }) =>
    wrap(
      <Calendar
        {...state}
        label="Day"
        emptyText="Choose a day"
        value={null}
        native="web"
        onValueChange={change}
      />
    )
  const view = render(scene({}))
  const click = () => fireEvent.click(view.container.querySelector('[data-day]')!)
  click()
  expect(change).toHaveBeenCalledTimes(1)
  expect(view.getByText('Choose a day')).toBeVisible()
  for (const state of [
    { loading: true },
    { loading: true, error: 'Try later' },
    { readOnly: true },
  ]) {
    view.rerender(scene(state))
    click()
    if (state.error) expect(view.getByRole('alert')).toHaveTextContent('Try later')
  }
  expect(change).toHaveBeenCalledTimes(1)
})

test('direct month and decade jumps clamp the day and respect the active bounds', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <Calendar
        label="Arrival"
        native={false}
        testID="arrival"
        locale="en-US"
        minimumDate={new Date(2024, 0, 1)}
        maximumDate={new Date(2036, 2, 31)}
        defaultValue={new Date(2024, 0, 31)}
        onValueChange={change}
      />
    )
  )
  fireEvent.click(view.getByRole('button', { name: 'Choose month, January' }))
  fireEvent.click(view.getByRole('button', { name: 'February' }))
  expect(view.getByTestId('arrival-2024-02-29')).toHaveFocus()
  fireEvent.click(view.getByRole('button', { name: 'Choose year, 2024' }))
  expect(view.getByRole('button', { name: '2023' })).toBeDisabled()
  fireEvent.click(view.getByRole('button', { name: '2034' }))
  expect(view.getByRole('button', { name: '2037' })).toBeDisabled()
  fireEvent.click(view.getByRole('button', { name: '2035' }))
  expect(view.getByTestId('arrival-2035-02-28')).toHaveFocus()
  expect(change).not.toHaveBeenCalled()
})
