import '@testing-library/jest-dom'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { Field, Form } from 'thestralui'
import { CurrencyField, NumberField, type Decimal } from 'thestralui/number-field'
import { MessageProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { edit, wrap } from './controlFixture'

afterEach(cleanup)

test('keeps decimal strings exact, normalizes negative zero and clears to null', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <NumberField
        label="Mass"
        locale="en-US"
        fractionDigits={12}
        onValueChange={change}
      />
    )
  )
  const input = view.getByRole('textbox', { name: 'Mass' })
  act(() => input.focus())
  edit(input, '-000.00')
  expect(change).toHaveBeenCalledExactlyOnceWith('0.00')
  edit(input, '000.00')
  expect(change).toHaveBeenCalledTimes(1)
  const exact = '123456789012345678901234567890.123456789000'
  edit(input, exact)
  expect(change).toHaveBeenLastCalledWith(exact)
  act(() => input.blur())
  expect(input).toHaveValue('123,456,789,012,345,678,901,234,567,890.123456789000')
  act(() => input.focus())
  edit(input, '9' + exact)
  edit(input, exact + '1')
  edit(input, '1e6')
  expect(change).toHaveBeenCalledTimes(2)
  edit(input, '')
  expect(change).toHaveBeenLastCalledWith(null)
})

test('a refused proposal restores the accepted editor and Form value', () => {
  const request = vi.fn()
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="mass">
          <Field.Item>
            <Field.Label>Mass</Field.Label>
            <NumberField
              name="inner"
              label="Mass"
              value="7.25"
              locale="en-US"
              onValueChange={request}
            />
          </Field.Item>
        </Field>
        <Field name="fee">
          <CurrencyField
            label="Fee (JPY)"
            currency="JPY"
            defaultValue="0"
            required
            readOnly
          />
        </Field>
        <Field name="extra" disabled>
          <NumberField label="Extra" required />
        </Field>
      </Form>
    )
  )
  const input = view.getByRole('textbox', { name: 'Mass' })
  act(() => input.focus())
  edit(input, '8.30')
  expect(request).toHaveBeenCalledExactlyOnceWith('8.30')
  expect(input).toHaveValue('7.25')
  expect(view.getByRole('textbox', { name: 'Extra' })).toBeDisabled()
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { mass: '7.25', fee: '0' },
    expect.anything()
  )
})

test('an incomplete draft blocks submit before blur and Escape restores the accepted value', () => {
  const submit = vi.fn()
  const errors = vi.fn()
  let issue: string | null = null
  function Payment() {
    const [amount, setAmount] = useState<Decimal | null>('24.50')
    return (
      <Form onSubmit={submit}>
        <Field name="amount" validate={() => issue}>
          <Field.Label>Amount (INR)</Field.Label>
          <CurrencyField
            native={['web']}
            label="Amount (INR)"
            currency="INR"
            locale="en-IN"
            required
            value={amount}
            onValueChange={setAmount}
            onDraftErrorChange={(message) => {
              issue = message
              errors(message)
            }}
          />
          <Field.Error />
        </Field>
      </Form>
    )
  }
  const view = render(wrap(<Payment />))
  const input = view.getByRole('textbox', { name: 'Amount (INR)' })
  const form = view.container.querySelector('form')!
  expect(errors).not.toHaveBeenCalled()
  act(() => input.focus())
  edit(input, '13.')
  expect(input).toHaveValue('13.')
  expect(errors).toHaveBeenCalledExactlyOnceWith('Enter a number')
  expect(view.queryByText('Enter a number')).toBeNull()
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  expect(view.getAllByText('Enter a number')).toHaveLength(1)
  expect(input).toHaveAccessibleDescription(/Enter a number/)
  fireEvent.keyDown(input, { key: 'Escape' })
  expect(input).toHaveValue('24.50')
  expect(errors).toHaveBeenLastCalledWith(null)
  edit(input, '00012.30')
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ amount: '12.30' }, expect.anything())
  edit(input, '')
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledTimes(1)
  expect(input).toHaveAttribute('aria-invalid', 'true')
})

test('enforces inclusive string bounds and recomputes a draft when limits change', () => {
  const change = vi.fn()
  const errors = vi.fn()
  const scene = (max: Decimal) =>
    wrap(
      <MessageProvider messages={{ 'number.range': 'Limit exceeded' }}>
        <NumberField
          label="Distance"
          locale="en-US"
          min="-0.125"
          max={max}
          onValueChange={change}
          onDraftErrorChange={errors}
        />
      </MessageProvider>
    )
  const view = render(scene('9007199254740992.001'))
  const input = view.getByRole('textbox')
  act(() => input.focus())
  edit(input, '-0.125')
  edit(input, '9007199254740992.001')
  expect(change.mock.calls).toEqual([['-0.125'], ['9007199254740992.001']])
  edit(input, '9007199254740992.002')
  edit(input, '9007199254740992.003')
  expect(errors).toHaveBeenCalledExactlyOnceWith('Limit exceeded')
  expect(change).toHaveBeenCalledTimes(2)
  view.rerender(scene('9007199254740992.003'))
  expect(errors).toHaveBeenLastCalledWith(null)
  expect(change).toHaveBeenCalledTimes(2)
})

test('rejects ambiguous grouping and the wrong currency without rounding', () => {
  const change = vi.fn()
  const errors = vi.fn()
  const view = render(
    wrap(
      <CurrencyField
        label="Fare"
        currency="JPY"
        locale="en-US"
        onValueChange={change}
        onDraftErrorChange={errors}
      />
    )
  )
  const input = view.getByRole('textbox', { name: /Fare.*JPY/ })
  act(() => input.focus())
  edit(input, '$1,234')
  edit(input, '12,34')
  edit(input, '1.1')
  expect(errors).toHaveBeenLastCalledWith('Use at most 0 decimal places')
  expect(change).not.toHaveBeenCalled()
  edit(input, '¥1,234')
  expect(change).toHaveBeenCalledExactlyOnceWith('1234')
  expect(errors).toHaveBeenLastCalledWith(null)
})

test('converts RTL Arabic currency text to an exact three-place KWD value', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <CurrencyField
        label="التكلفة"
        currency="KWD"
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        onValueChange={change}
      />
    )
  )
  const input = view.getByRole('textbox')
  act(() => input.focus())
  edit(input, '\u061c-\u200f١٬٢٣٤٫٥٦٧\u00a0د.ك.\u200f')
  expect(change).toHaveBeenCalledExactlyOnceWith('-1234.567')
  edit(input, '١٢٣٤٫٥٦٧٨')
  expect(change).toHaveBeenCalledTimes(1)
})

test('keeps localized edits and exact amounts when Intl lacks formatToParts', () => {
  const prototype = Intl.NumberFormat.prototype
  const original = prototype.formatToParts
  Reflect.set(prototype, 'formatToParts', undefined)
  try {
    const change = vi.fn()
    const view = render(
      wrap(
        <>
          <CurrencyField
            label="Amount"
            locale="en-IN"
            currency="INR"
            defaultValue="123456.70"
          />
          <NumberField label="Mass" locale="de-DE" onValueChange={change} />
          <CurrencyField
            label="Cost"
            locale="ar-EG-u-nu-arab"
            currency="KWD"
            onValueChange={change}
          />
        </>
      )
    )
    const [amount, mass, cost] = view.getAllByRole('textbox')
    expect(amount).toHaveValue('₹1,23,456.70')
    act(() => mass.focus())
    edit(mass, '9007199254740993,50')
    expect(change).toHaveBeenLastCalledWith('9007199254740993.50')
    act(() => cost.focus())
    expect(mass).toHaveValue('9.007.199.254.740.993,50')
    const arabic = new Intl.NumberFormat('ar-EG-u-nu-arab', {
      style: 'currency',
      currency: 'KWD',
    }).format(-1234.567)
    edit(cost, arabic)
    expect(change).toHaveBeenLastCalledWith('-1234.567')
    act(() => cost.blur())
    expect(cost).toHaveValue(arabic)
    act(() => cost.focus())
    expect(cost).toHaveValue('-١٢٣٤٫٥٦٧')
  } finally {
    prototype.formatToParts = original
  }
})

test('invalid bounds or unsupported currency lock entry without editing the owner', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <>
        <NumberField label="Reversed" min="10" max="2" onValueChange={change} />
        <CurrencyField label="Unknown" currency="123" onValueChange={change} />
      </>
    )
  )
  for (const editor of view.getAllByRole('textbox')) {
    expect(editor).toBeDisabled()
    edit(editor, '4')
  }
  expect(change).not.toHaveBeenCalled()
})

test('an accepted draft follows a new locale and grouping preference without another edit', () => {
  const change = vi.fn()
  const scene = (locale: string) =>
    wrap(
      <NumberField
        locale={locale}
        label="Volume"
        useGrouping={false}
        onValueChange={change}
      />
    )
  const view = render(scene('en-US'))
  const input = view.getByRole('textbox')
  act(() => input.focus())
  edit(input, '12345.60')
  view.rerender(scene('de-DE'))
  expect(input).toHaveValue('12345,60')
  act(() => input.blur())
  expect(input).toHaveValue('12345,60')
  expect(change).toHaveBeenCalledExactlyOnceWith('12345.60')
})
