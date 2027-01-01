import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { Field, Form } from 'thestralui'
import { ColorPicker } from 'thestralui/color-picker'
import { ColorPicker as Drawn } from 'thestralui/color-picker/same-style'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

test('a refused color leaves the lowercase owner value in Form', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="accent">
          <Field.Item>
            <Field.Label>Accent</Field.Label>
            <ColorPicker
              label="Accent"
              native="web"
              name="inner"
              testID="accent"
              required
              value="#AA00BC"
              onValueChange={change}
            />
          </Field.Item>
        </Field>
        <Field name="fixed">
          <Drawn label="Text" readOnly defaultValue="#FFFFFF" />
        </Field>
        <Field name="excluded" disabled>
          <ColorPicker native label="Outline" testID="outline" />
        </Field>
      </Form>
    )
  )
  const color = view.getByTestId('accent')
  expect(color).toHaveAttribute('type', 'color')
  expect(color).toHaveValue('#aa00bc')
  expect(view.getByTestId('outline')).toBeDisabled()
  expect(change).not.toHaveBeenCalled()
  fireEvent.change(color, { target: { value: '#17263c' } })
  expect(change).toHaveBeenCalledExactlyOnceWith('#17263c')
  expect(color).toHaveValue('#aa00bc')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { accent: '#aa00bc', fixed: '#ffffff' },
    expect.anything()
  )
})

test('invalid external colors open with a black repair draft', async () => {
  const change = vi.fn()
  const view = render(
    wrap(<Drawn label="Ink" testID="ink" value="#abc" onValueChange={change} />)
  )
  expect(view.getByTestId('ink-code')).toHaveTextContent('#abc')
  expect(view.container).toHaveTextContent('Use # followed by six hexadecimal digits')
  fireEvent.click(view.getByTestId('ink'))
  const hex = await view.findByTestId('ink-hex')
  expect(hex).toHaveValue('#000000')
  fireEvent.change(hex, { target: { value: '#000000ff' } })
  expect(view.getByTestId('ink-apply')).toBeDisabled()
  fireEvent.change(hex, { target: { value: '#FEDCBA' } })
  fireEvent.click(view.getByTestId('ink-apply'))
  expect(change).toHaveBeenCalledExactlyOnceWith('#fedcba')
  expect(view.getByTestId('ink-code')).toHaveTextContent('#abc')
})

test('the draft editors submit a single accepted string through Field', async () => {
  const submit = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="brand">
          <Field.Label>Brand</Field.Label>
          <Drawn label="Brand" testID="brand" onValueChange={change} />
        </Field>
      </Form>
    )
  )
  const trigger = view.getByTestId('brand')
  fireEvent.click(trigger)
  const hex = await view.findByTestId('brand-hex')
  expect(hex).toHaveValue('#000000')
  fireEvent.change(hex, { target: { value: '#F0E1A2' } })
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(view.getByTestId('brand-apply'))
  expect(change).toHaveBeenCalledExactlyOnceWith('#f0e1a2')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ brand: '#f0e1a2' }, expect.anything())
})

test('channel summaries use local digits and keep hex left to right', async () => {
  const view = render(
    wrap(
      <Drawn
        label="الخلفية"
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        testID="color"
        defaultValue="#1f2d3c"
      />
    )
  )
  fireEvent.click(view.getByTestId('color'))
  const surface = await view.findByTestId('color-surface')
  expect(surface).toHaveTextContent('٣١')
  expect(surface).toHaveTextContent('٤٥')
  expect(surface).toHaveTextContent('٦٠')
  const red = view.getByTestId('color-red')
  expect(red).toHaveAttribute('aria-valuenow', '31')
  fireEvent.keyDown(red, { key: 'End' })
  expect(view.getByTestId('color-hex')).toHaveValue('#ff2d3c')
  fireEvent.click(view.getByTestId('color-cancel'))
  expect(view.getByTestId('color-code')).toHaveTextContent('#1f2d3c')
})

test('moving from the trigger into the draft keeps a single focus session', async () => {
  const focus = vi.fn()
  const blur = vi.fn()
  const view = render(
    wrap(<Drawn label="Ink" testID="ink" onFocus={focus} onBlur={blur} />)
  )
  const trigger = view.getByTestId('ink')
  fireEvent.focus(trigger)
  fireEvent.click(trigger)
  const hex = await view.findByTestId('ink-hex')
  fireEvent.blur(trigger, { relatedTarget: hex })
  expect(focus).toHaveBeenCalledTimes(1)
  expect(blur).not.toHaveBeenCalled()
  fireEvent.click(view.getByTestId('ink-cancel'))
  expect(blur).toHaveBeenCalledTimes(1)
})
