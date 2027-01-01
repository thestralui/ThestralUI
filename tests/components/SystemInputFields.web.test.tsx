import '@testing-library/jest-dom'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { Field, Form } from 'thestralui'
import {
  SystemColorWell,
  SystemDatePicker,
  SystemPicker,
  SystemStepper,
} from 'thestralui/glass/native'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const date = new Date(2026, 0, 3)
const options = [
  { label: 'One', value: '1' },
  { label: 'Two', value: '2' },
]
const control = { label: 'Fallback', onValueChange: () => {} }
afterEach(cleanup)

test.each([
  ['date', 'input[type=date]', <SystemDatePicker key="date" {...control} value={date} />],
  [
    'color',
    'input[type=color]',
    <SystemColorWell key="color" {...control} value="#115599" />,
  ],
  ['amount', '[role=group]', <SystemStepper key="amount" {...control} value={2} />],
  [
    'menu',
    'select',
    <SystemPicker key="menu" {...control} value="1" options={options} />,
  ],
  [
    'wheel',
    'select',
    <SystemPicker
      key="wheel"
      {...control}
      presentation="wheel"
      value="1"
      options={options}
    />,
  ],
  [
    'options',
    '[role=radiogroup]',
    <SystemPicker
      key="options"
      {...control}
      presentation="inline"
      value="1"
      options={options}
    />,
  ],
  [
    'calendar',
    '[role=group]',
    <SystemDatePicker
      key="calendar"
      {...control}
      presentation="inline"
      mode="datetime"
      value={date}
    />,
  ],
] as const)(
  '%s associates the Field label and visible messages with the widget',
  (_, selector, widget) => {
    const scene = (invalid: boolean) => (
      <ThestralUIProvider config={config}>
        <Field invalid={invalid}>
          <Field.Label>Selection</Field.Label>
          <Field.Description>Choose a value</Field.Description>
          {widget}
          <Field.Error>Unavailable</Field.Error>
        </Field>
      </ThestralUIProvider>
    )
    const page = render(scene(true))
    const target = page.container.querySelector(selector)!
    expect(target).toHaveAccessibleName('Selection')
    expect(target).toHaveAccessibleDescription('Choose a value Unavailable')
    expect(target).toHaveAttribute('aria-invalid', 'true')
    expect(target.id).toBeTruthy()
    expect(page.getByText('Selection')).toHaveAttribute('for', target.id)
    expect(page.container.querySelectorAll(`[id="${target.id}"]`)).toHaveLength(1)
    page.rerender(scene(false))
    expect(target).not.toHaveAttribute('aria-invalid')
    expect(target).toHaveAccessibleDescription('Choose a value')
  }
)

test('standalone system fields accept an external ID, name and error', () => {
  const attributes = {
    ...control,
    'aria-labelledby': 'label',
    'aria-describedby': 'error',
    'aria-invalid': true,
  }
  const page = render(
    <ThestralUIProvider config={config}>
      <span id="label">Selection</span>
      <span id="error">Unavailable</span>
      <SystemDatePicker {...attributes} id="date" value={date} />
      <SystemStepper {...attributes} id="amount" value={2} />
      <SystemColorWell {...attributes} id="color" value="#115599" />
      <SystemPicker {...attributes} id="menu" options={options} value="1" />
    </ThestralUIProvider>
  )
  for (const id of ['date', 'amount', 'color', 'menu']) {
    const target = page.container.querySelector('#' + id)
    expect(target).toHaveAccessibleName('Selection')
    expect(target).toHaveAccessibleDescription('Unavailable')
    expect(target).toHaveAttribute('aria-invalid', 'true')
  }
})

test('Field validates controlled changes, submits typed values and excludes disabled controls', () => {
  const submit = vi.fn()
  function Booking() {
    const [amount, setAmount] = useState(1)
    return (
      <Form onSubmit={submit}>
        <Field name="date">
          <SystemDatePicker {...control} value={date} />
        </Field>
        <Field name="color">
          <SystemColorWell {...control} value="#115599" />
        </Field>
        <Field name="choice">
          <SystemPicker {...control} options={options} value="1" />
        </Field>
        <Field name="extra" disabled>
          <SystemPicker {...control} options={options} value="2" presentation="inline" />
        </Field>
        <Field
          name="amount"
          validationMode="onChange"
          validate={(value) => (value === 2 ? 'Only one available' : null)}
        >
          <Field.Label>Seats</Field.Label>
          <SystemStepper
            label="Seats"
            id="seats"
            value={amount}
            onValueChange={setAmount}
          />
          <Field.Error />
        </Field>
      </Form>
    )
  }
  const page = render(
    <ThestralUIProvider config={config}>
      <Booking />
    </ThestralUIProvider>
  )
  const form = page.container.querySelector('form')!
  expect(page.getByRole('radio', { name: 'One' })).toBeDisabled()
  expect(page.getByText('Seats')).toHaveAttribute('for', 'seats')
  const seats = page.getByRole('group', { name: 'Seats' })
  fireEvent.click(page.getByText('Seats'))
  expect(seats).toHaveFocus()
  expect(seats).toHaveTextContent('1')
  fireEvent.click(page.getByRole('button', { name: 'Seats +' }))
  expect(seats).toHaveAccessibleDescription('Only one available')
  const calendar = page.container.querySelector<HTMLInputElement>('input[type=date]')!
  act(() => calendar.focus())
  expect(calendar).toHaveFocus()
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  expect(seats).toHaveFocus()
  fireEvent.click(page.getByRole('button', { name: 'Seats −' }))
  expect(seats).not.toHaveAttribute('aria-invalid')
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledWith(
    { date, color: '#115599', choice: '1', amount: 1 },
    expect.anything()
  )
})

test('moving between the calendar and time input stays inside one Field', () => {
  const validate = vi.fn(() => 'Invalid time')
  const page = render(
    <ThestralUIProvider config={config}>
      <span id="zone">Local time</span>
      <Field validationMode="onBlur" validate={validate}>
        <Field.Label>Starts</Field.Label>
        <SystemDatePicker
          {...control}
          value={date}
          presentation="inline"
          mode="datetime"
          aria-describedby="zone"
        />
        <Field.Error />
      </Field>
    </ThestralUIProvider>
  )
  const day = page.getByRole('button', { pressed: true })
  const time = page.container.querySelector('input[type=time]')!
  fireEvent.focus(day)
  fireEvent.blur(day, { relatedTarget: time })
  expect(validate).not.toHaveBeenCalled()
  fireEvent.focus(time)
  fireEvent.blur(time)
  expect(validate).toHaveBeenCalledExactlyOnceWith(date, {})
  expect(time).toHaveAccessibleDescription('Local time Invalid time')
  expect(time).toHaveAttribute('aria-invalid', 'true')
})
