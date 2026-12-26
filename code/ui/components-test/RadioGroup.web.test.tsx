import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { RadioGroup } from '@thestralui/radio-group'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('passes accessible names to the native HTML radio inputs', () => {
  const { getByRole } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <RadioGroup native aria-label="Notifications">
        <RadioGroup.Item value="email" aria-label="Email" />
        <span id="sms-label">SMS</span>
        <RadioGroup.Item value="sms" aria-labelledby="sms-label" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  expect(getByRole('radio', { name: 'Email' })).toHaveAttribute('type', 'radio')
  expect(getByRole('radio', { name: 'SMS' })).toHaveAttribute('type', 'radio')
})

afterEach(() => {
  vi.restoreAllMocks()
})

test('a quick RTL arrow press checks the newly focused radio in the form', async () => {
  const { getByRole } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <form aria-label="Preferences">
        <RadioGroup
          name="choice"
          dir="rtl"
          orientation="horizontal"
          defaultValue="middle"
        >
          {['first', 'middle', 'last'].map((value) => (
            <RadioGroup.Item key={value} value={value} aria-label={value} />
          ))}
        </RadioGroup>
      </form>
    </ThestralUIProvider>
  )

  const first = getByRole('radio', { name: 'first' })
  const middle = getByRole('radio', { name: 'middle' })
  act(() => middle.focus())
  fireEvent.keyDown(middle, { key: 'ArrowRight' })
  fireEvent.keyUp(middle, { key: 'ArrowRight' })
  await waitFor(() => expect(first).toBeChecked())
  expect(first).toHaveFocus()
  expect(new FormData(getByRole('form') as HTMLFormElement).get('choice')).toBe('first')
})

describe('RadioGroup indicator', () => {
  test('does not forward theme interaction props to the DOM', () => {
    const errors: string[] = []
    vi.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args.join(' '))
    })

    const rendered = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <RadioGroup defaultValue="one" aria-label="choices">
          <RadioGroup.Item value="one">
            <RadioGroup.Indicator data-testid="radio-indicator" />
          </RadioGroup.Item>
        </RadioGroup>
      </ThestralUIProvider>
    )

    expect(rendered.getByTestId('radio-indicator')).toBeVisible()
    expect(errors.filter((message) => message.includes('pressTheme'))).toEqual([])
  })
})

test('a controlled native radio change does not feed clicks back into the owner', () => {
  const change = vi.fn()
  const group = (value: string) => (
    <ThestralUIProvider config={config}>
      <RadioGroup native name="updates" value={value} onValueChange={change}>
        <RadioGroup.Item value="one" aria-label="One" />
        <RadioGroup.Item value="two" aria-label="Two" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  const page = render(group('one'))
  const first = page.getByRole('radio', { name: 'One' })
  const second = page.getByRole('radio', { name: 'Two' })
  expect(first).toBeChecked()
  page.rerender(group('two'))
  expect(first).not.toBeChecked()
  expect(second).toBeChecked()
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(first)
  expect(change).toHaveBeenCalledExactlyOnceWith('one')
  // The owner declined the edit, so the browser must retain its selection.
  expect(first).not.toBeChecked()
  expect(second).toBeChecked()
})

test.each(['group', 'item'])('the indicator inherits its %s disabled state', (source) => {
  const page = render(
    <ThestralUIProvider config={config}>
      <RadioGroup disabled={source === 'group'} value="a">
        <RadioGroup.Item value="a" disabled={source === 'item'}>
          <RadioGroup.Indicator data-testid="mark" />
        </RadioGroup.Item>
      </RadioGroup>
    </ThestralUIProvider>
  )
  expect(page.getByTestId('mark')).toHaveAttribute('data-disabled', '')
})

test('responsive radio orientation drives arrow selection and the announced axis', async () => {
  const scene = (orientation: 'horizontal hover:vertical' | 'vertical') => (
    <ThestralUIProvider config={config}>
      <RadioGroup orientation={orientation} defaultValue="one">
        <RadioGroup.Item value="one" aria-label="One" />
        <RadioGroup.Item value="two" aria-label="Two" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  const page = render(scene('horizontal hover:vertical'))
  expect(page.getByRole('radiogroup')).toHaveAttribute('aria-orientation', 'horizontal')
  const first = page.getByRole('radio', { name: 'One' })
  const second = page.getByRole('radio', { name: 'Two' })
  act(() => first.focus())
  fireEvent.keyDown(first, { key: 'ArrowRight' })
  fireEvent.keyUp(first, { key: 'ArrowRight' })
  await waitFor(() => expect(second).toBeChecked())
  page.rerender(scene('vertical'))
  expect(second).toBeChecked()
  expect(second).toHaveFocus()
  expect(page.getByRole('radiogroup')).toHaveAttribute('aria-orientation', 'vertical')
  fireEvent.keyDown(second, { key: 'ArrowUp' })
  fireEvent.keyUp(second, { key: 'ArrowUp' })
  await waitFor(() => expect(first).toBeChecked())
})
