import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Field, Form } from 'thestralui'
import { PhoneField } from 'thestralui/phone-field'
import { afterEach, expect, test, vi } from 'vitest'
import { edit, wrap } from './controlFixture'

afterEach(cleanup)

test('local digits and international paste produce one canonical proposal per edit', () => {
  const change = vi.fn()
  const country = vi.fn()
  const view = render(
    wrap(
      <PhoneField
        label="Mobile"
        defaultCountry="IN"
        locale="hi-IN-u-nu-deva"
        onCountryChange={country}
        onValueChange={change}
      />
    )
  )
  const input = view.getByRole('textbox', { name: 'Mobile' })
  const picker = view.getByRole('combobox', { name: 'Country or region' })
  expect(picker).toHaveValue('IN')
  expect(change).not.toHaveBeenCalled()
  expect(country).not.toHaveBeenCalled()
  edit(input, '९८७६५ ४३२१०')
  expect(change).toHaveBeenCalledExactlyOnceWith('+919876543210')
  expect(country).not.toHaveBeenCalled()
  edit(input, '+1 (202) 555-0123')
  expect(change).toHaveBeenCalledTimes(2)
  expect(change).toHaveBeenLastCalledWith('+12025550123')
  expect(country).toHaveBeenCalledExactlyOnceWith('US')
  expect(picker).toHaveValue('US')
  edit(input, '')
  expect(change).toHaveBeenLastCalledWith('')
  expect(picker).toHaveValue('US')
})

test('an owner can reject a pasted number without changing the accepted country', () => {
  const request = vi.fn()
  const submit = vi.fn()
  const scene = (value: string) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="mobile">
          <Field.Item>
            <Field.Label>Mobile</Field.Label>
            <PhoneField
              name="inner"
              label="Mobile"
              defaultCountry="IN"
              value={value}
              onValueChange={request}
            />
          </Field.Item>
        </Field>
      </Form>
    )
  const view = render(scene('+442079460958'))
  const input = view.getByRole('textbox', { name: 'Mobile' }) as HTMLInputElement
  const picker = view.getByRole('combobox')
  expect(picker).toHaveValue('GB')
  const before = input.value
  edit(input, '+1 202 555 0123')
  expect(request).toHaveBeenCalledExactlyOnceWith('+12025550123')
  expect(input).toHaveValue(before)
  expect(picker).toHaveValue('GB')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { mobile: '+442079460958' },
    expect.anything()
  )
  view.rerender(scene('+919876543210'))
  expect(picker).toHaveValue('IN')
  expect(request).toHaveBeenCalledTimes(1)
})

test('country names follow the locale and fall back to the short code', () => {
  const scene = (locale: string) =>
    wrap(<PhoneField label="Mobile" defaultCountry="DE" locale={locale} />)
  const view = render(scene('de-DE'))
  const picker = view.getByRole('combobox') as HTMLSelectElement
  const labels = Array.from(picker.options, (option) => option.text)
  expect(labels).toEqual([...labels].sort(new Intl.Collator('de-DE').compare))
  expect(picker.selectedOptions[0].text).toBe('Deutschland +49')
  expect(view.getByText('DE +49')).toHaveAttribute('aria-hidden', 'true')
  view.rerender(scene('fr-FR'))
  expect(picker.selectedOptions[0].text).toBe('Allemagne +49')
  try {
    vi.stubGlobal('Intl', Object.create(Intl, { DisplayNames: { value: undefined } }))
    view.rerender(scene('en-US'))
    expect(picker.selectedOptions[0].text).toBe('DE +49')
    expect(picker.value).toBe('DE')
  } finally {
    vi.unstubAllGlobals()
  }
})

test('an empty field changes dialling plan before handling a British trunk prefix', () => {
  const country = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <PhoneField
        label="Office"
        countryLabel="Office region"
        defaultCountry="IN"
        onCountryChange={country}
        onValueChange={change}
      />
    )
  )
  const picker = view.getByRole('combobox', { name: 'Office region' })
  edit(picker, 'GB')
  expect(country).toHaveBeenCalledExactlyOnceWith('GB')
  expect(change).not.toHaveBeenCalled()
  edit(view.getByRole('textbox'), '020 7946 0958')
  expect(change).toHaveBeenCalledExactlyOnceWith('+442079460958')
})

test('Field validates the number, excludes disabled controls and submits RTL digits', () => {
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="contact">
          <Field.Label>الهاتف</Field.Label>
          <PhoneField
            label="الهاتف"
            countryLabel="البلد"
            direction="rtl"
            locale="ar-EG-u-nu-arab"
            defaultCountry="IN"
            required
          />
          <Field.Error />
        </Field>
        <Field name="office">
          <PhoneField
            label="Office"
            defaultCountry="GB"
            defaultValue="+442079460958"
            readOnly
          />
        </Field>
        <Field name="unused" disabled>
          <PhoneField
            label="Backup"
            countryLabel="Backup region"
            defaultCountry="US"
            required
          />
        </Field>
      </Form>
    )
  )
  const form = view.container.querySelector('form')!
  const input = view.getByRole('textbox', { name: 'الهاتف' })
  expect(view.getByRole('textbox', { name: 'Office' })).toHaveAttribute('readonly')
  expect(view.getByRole('textbox', { name: 'Backup' })).toBeDisabled()
  expect(view.getByRole('combobox', { name: 'Backup region' })).toBeDisabled()
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  expect(input).toHaveFocus()
  expect(input).toHaveAttribute('aria-invalid', 'true')
  edit(input, '٩٨٧٦٥٤٣٢١٠')
  expect(input).toHaveValue('٩٨٧٦٥\u200e \u200e٤٣٢١٠')
  edit(input, '٩٨٧٦٥\u200e \u200e٤٣٢١')
  edit(input, '٩٨٧٦٥\u200e \u200e٤٣٢١٠')
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { contact: '+919876543210', office: '+442079460958' },
    expect.anything()
  )
})

test('normalizes initial values, external replacements and shared calling codes', () => {
  const submit = vi.fn()
  const country = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="personal">
          <PhoneField
            label="Personal"
            defaultValue="+1 (416) 555-0123"
            onCountryChange={country}
          />
        </Field>
        <Field name="work">
          <PhoneField label="Work" defaultValue="+39 02 1234 5678" />
        </Field>
      </Form>
    )
  )
  expect(view.getAllByRole('combobox')[0]).toHaveValue('CA')
  expect(view.getAllByRole('combobox')[1]).toHaveValue('IT')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { personal: '+14165550123', work: '+390212345678' },
    expect.anything()
  )
  expect(country).not.toHaveBeenCalled()
})

test('recognizes international access codes and never appends extension digits', () => {
  const change = vi.fn()
  const view = render(
    wrap(<PhoneField label="Mobile" defaultCountry="IN" onValueChange={change} />)
  )
  const input = view.getByRole('textbox')
  edit(input, '0012025550123')
  expect(view.getByRole('combobox')).toHaveValue('US')
  expect(change).toHaveBeenLastCalledWith('+12025550123')
  edit(input, 'tel:+91 98765 43210')
  expect(change).toHaveBeenLastCalledWith('+919876543210')
  expect(view.getByRole('combobox')).toHaveValue('IN')
  edit(input, '+1 202 555 0123 ext. 9')
  edit(input, '+44+20 7946 0958')
  expect(change).toHaveBeenCalledTimes(2)
  expect(input).toHaveValue('98765 43210')
})

test('external number replacements change the dialling plan without emitting edits', () => {
  const country = vi.fn()
  const scene = (value: string) =>
    wrap(<PhoneField label="Number" value={value} onCountryChange={country} />)
  const view = render(scene('+442079460958'))
  view.rerender(scene('+919876543210'))
  view.rerender(scene(''))
  expect(view.getByRole('combobox')).toHaveValue('IN')
  expect(country).not.toHaveBeenCalled()
})
