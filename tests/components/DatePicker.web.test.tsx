import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Field, Form } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { DatePicker } from 'thestralui/date-picker'
import { DatePicker as Drawn } from 'thestralui/date-picker/same-style'
import {
  dayKey,
  civil,
  parseDay,
  pageMonth,
  weekStart,
} from '../../packages/ui/src/components/forms/date-picker/civil-day.model'
import {
  editLocal,
  editField,
  editNativeDate,
} from '../../packages/ui/src/components/forms/date-picker/date-picker.model'
import { wrap } from './controlFixture'

afterEach(cleanup)

test('a leap day preserves hidden time and clamps the last legal minute', () => {
  const original = new Date(2024, 1, 28, 18, 20, 3, 123)
  const last = new Date(2024, 2, 1, 11, 15)
  const change = vi.fn()
  const view = render(
    wrap(
      <Drawn
        label="Appointment"
        locale="ar-EG-u-nu-arab"
        direction="rtl"
        testID="visit"
        presentation="inline"
        maximumDate={last}
        defaultValue={original}
        onValueChange={change}
      />
    )
  )
  const leap = view.getByTestId('visit-2024-02-29')
  expect(leap).toHaveTextContent('٢٩')
  fireEvent.click(leap)
  expect(change).toHaveBeenCalledExactlyOnceWith(new Date(2024, 1, 29, 18, 20, 3, 123))
  fireEvent.keyDown(leap, { key: 'ArrowLeft' })
  const march = view.getByTestId('visit-2024-03-01')
  expect(march).toHaveFocus()
  fireEvent.click(march)
  expect(change).toHaveBeenLastCalledWith(last)
  expect(original.getDate()).toBe(28)
})
test('a declined platform edit leaves the accepted Date in Form', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const when = new Date(2024, 1, 29, 9, 15)
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="visit">
          <Field.Item>
            <DatePicker native="web" label="Visit" value={when} onValueChange={change} />
          </Field.Item>
        </Field>
      </Form>
    )
  )
  const input = view.container.querySelector('input')!
  fireEvent.change(input, { target: { value: '2024-03-01' } })
  expect(change).toHaveBeenCalledExactlyOnceWith(new Date(2024, 2, 1, 9, 15))
  expect(input).toHaveValue('2024-02-29')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ visit: when }, expect.anything())
})
test('renders a neutral server default and respects local week conventions', () => {
  expect(renderToString(wrap(<DatePicker label="Today" />))).toContain('—')
  expect(parseDay('2023-02-29')).toBeNull()
  expect(dayKey(pageMonth(civil(24, 0, 31), 1))).toBe('0024-02-29')
  expect(weekStart('fr-FR')).toBe(1)
  expect(weekStart('ar-EG')).toBe(6)
  expect(weekStart('en-IN')).toBe(0)
  expect(weekStart('ar-AE', 0)).toBe(0)
})
test('rejects Paris gaps and keeps an untouched overlap instant', () => {
  const tz = process.env.TZ
  try {
    process.env.TZ = 'Europe/Paris'
    const march = new Date(2024, 2, 31, 1, 30)
    if (new Date(2024, 2, 31, 2, 30).getHours() === 3) {
      expect(editField('02:30', march, 'time', {})).toBeNull()
      const second = new Date('2024-10-27T02:30:00+01:00')
      expect(editLocal(second, {}, second)).toBe(second)
      expect(editNativeDate(second, new Date(+second), 'time', {})).toBe(second)
      expect(
        editNativeDate(second, new Date('2024-10-27T02:15:00+01:00'), 'datetime', {})
      ).toEqual(new Date('2024-10-27T02:15:00+02:00'))
      expect(editLocal(second, {}, second, [2, 15])).toEqual(
        new Date('2024-10-27T02:15:00+02:00')
      )
    }
    expect(editField('08:17', march, 'time', {})).toEqual(new Date(2024, 2, 31, 8, 17))
  } finally {
    if (tz === undefined) delete process.env.TZ
    else process.env.TZ = tz
  }
})

test('native date edits preserve hidden fields and time edits use minute precision', () => {
  const current = new Date(2024, 1, 28, 9, 10, 42, 123)
  const picked = new Date(2024, 1, 29, 10, 15, 42, 123)
  expect(editNativeDate(current, picked, 'time', {})).toEqual(
    new Date(2024, 1, 28, 10, 15)
  )
  expect(editNativeDate(current, picked, 'date', {})).toEqual(
    new Date(2024, 1, 29, 9, 10, 42, 123)
  )
  expect(editNativeDate(current, picked, 'datetime', {})).toEqual(
    new Date(2024, 1, 29, 10, 15)
  )
  const maximumDate = new Date(2024, 1, 28, 10, 14, 22)
  expect(editNativeDate(current, picked, 'time', { maximumDate })).toBe(maximumDate)
  expect(current.getMilliseconds()).toBe(123)
})

test('a new bound changes the submitted instant without an edit', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const last = new Date(2026, 11, 31, 12, 30)
  const scene = (maximumDate?: Date) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="visit">
          <DatePicker
            native
            label="Visit"
            defaultValue={new Date(2027, 0, 4)}
            maximumDate={maximumDate}
            onValueChange={change}
          />
        </Field>
      </Form>
    )
  const view = render(scene())
  view.rerender(scene(last))
  expect(view.container.querySelector('input')).toHaveValue('2026-12-31')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ visit: last }, expect.anything())
  expect(change).not.toHaveBeenCalled()
})

test('date and time columns preserve leap-day intent and zero seconds only on a time edit', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <Drawn
        label="Appointment"
        presentation="wheels"
        mode="datetime"
        testID="visit"
        locale="en-US"
        defaultValue={new Date(2024, 1, 29, 14, 38, 12, 345)}
        onValueChange={change}
      />
    )
  )
  const column = (key: string) => view.getByTestId('visit-' + key)
  expect(column('dayPeriod')).toHaveAttribute(
    'aria-valuetext',
    expect.stringContaining('PM')
  )
  fireEvent.keyDown(column('year'), { key: 'ArrowDown' })
  expect(change).toHaveBeenLastCalledWith(new Date(2025, 1, 28, 14, 38, 12, 345))
  fireEvent.keyDown(column('dayPeriod'), { key: 'Home' })
  expect(change).toHaveBeenLastCalledWith(new Date(2025, 1, 28, 2, 38))
  fireEvent.keyDown(column('minute'), { key: 'ArrowUp' })
  expect(change).toHaveBeenLastCalledWith(new Date(2025, 1, 28, 2, 37))
})

test('changing the inline platform day cannot silently skip a missing hour', () => {
  const original = new Date(2024, 2, 30, 2, 30)
  const change = vi.fn()
  const scene = (value: Date) =>
    wrap(
      <DatePicker
        native
        label="Appointment"
        presentation="inline"
        mode="datetime"
        value={value}
        onValueChange={change}
      />
    )
  const view = render(scene(original))
  fireEvent.click(view.container.querySelector('[data-day="2024-03-31"]')!)
  if (new Date(2024, 2, 31, 2, 30).getHours() !== 2) {
    expect(change).not.toHaveBeenCalled()
    expect(view.getByRole('alert')).toHaveTextContent('This local time does not exist')
  } else {
    expect(change).toHaveBeenCalledExactlyOnceWith(new Date(2024, 2, 31, 2, 30))
  }
  view.rerender(scene(new Date(2024, 3, 1, 10, 0)))
  expect(view.queryByRole('alert')).toBeNull()
})
