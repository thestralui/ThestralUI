import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { Field, Form } from 'thestralui'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)
import { DateRangePicker } from 'thestralui/date-range-picker'
import {
  selectDay,
  available,
} from '../../packages/ui/src/components/forms/calendar/date-range-picker.model'
const start = new Date(2024, 1, 28, 12)
const end = new Date(2024, 1, 29, 12)
test('restarts an interval and accepts two taps on the same day', () => {
  const half = selectDay({ start, end }, end)
  const earlier = selectDay(half, start)
  expect(earlier).toEqual({ start, end: null })
  expect(selectDay(earlier, start)).toEqual({ start, end: start })
  expect(available({ start, end }, { maximumDate: start })).toBe(false)
})
test('a refused clear leaves both endpoints together in Form', () => {
  const request = vi.fn()
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="stay">
          <Field.Item>
            <DateRangePicker
              testID="stay"
              label="Stay"
              direction="rtl"
              locale="ar-EG-u-nu-arab"
              value={{ start, end }}
              onValueChange={request}
            />
          </Field.Item>
        </Field>
      </Form>
    )
  )
  fireEvent.click(view.getByTestId('stay-clear'))
  expect(request).toHaveBeenCalledExactlyOnceWith(null)
  expect(view.getByTestId('stay')).toHaveTextContent('٢٨')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { stay: { start, end } },
    expect.anything()
  )
})
test('rejects reversed owner intervals without swapping them', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <DateRangePicker
        label="Trip"
        value={{ start: end, end: start }}
        onValueChange={change}
      />
    )
  )
  expect(view.getByRole('alert')).toHaveTextContent('Choose an available range')
  expect(change).not.toHaveBeenCalled()
})
test('Escape discards an incomplete selection', async () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <DateRangePicker
        label="Trip"
        testID="trip"
        defaultValue={{ start, end }}
        onValueChange={change}
      />
    )
  )
  fireEvent.click(view.getByTestId('trip'))
  const day = await view.findByTestId('trip-2024-02-28')
  fireEvent.click(day)
  expect(view.getByTestId('trip-apply')).toBeDisabled()
  fireEvent.keyDown(day, { key: 'Escape' })
  expect(change).not.toHaveBeenCalled()
})
