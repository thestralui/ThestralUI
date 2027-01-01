import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Field, Form } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'
import { Stepper } from 'thestralui/stepper'
import { Stepper as Drawn } from 'thestralui/stepper/same-style'
import { wrap } from './controlFixture'

afterEach(cleanup)

test('snaps from the minimum and keeps logical arrows in RTL', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <Drawn
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        min={0.1}
        max={0.46}
        step={0.1}
        label="Weight"
        onValueChange={change}
      />
    )
  )
  const more = view.getByRole('button', { name: 'Weight +' })
  const less = view.getByRole('button', { name: 'Weight −' })
  expect(less).toBeDisabled()
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(more)
  fireEvent.keyDown(more, { key: 'ArrowLeft' })
  expect(view.getByText('٠٫٣')).toBeVisible()
  fireEvent.keyDown(more, { key: 'End' })
  expect(more).toBeDisabled()
  fireEvent.keyDown(less, { key: 'Home' })
  expect(change.mock.calls).toEqual([[0.2], [0.3], [0.4], [0.1]])
})

test('refused proposals never change the form value', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="count">
          <Field.Item>
            <Field.Label>Count</Field.Label>
            <Stepper label="Count" required value={0} onValueChange={change} />
          </Field.Item>
        </Field>
        <Field name="locked">
          <Stepper native={['web']} label="Refills" defaultValue={8} readOnly />
        </Field>
        <Field name="absent" disabled>
          <Stepper label="Bags" />
        </Field>
      </Form>
    )
  )
  fireEvent.click(view.getByRole('button', { name: 'Count +' }))
  expect(change).toHaveBeenCalledExactlyOnceWith(1)
  expect(view.getByRole('button', { name: 'Refills +' })).toBeDisabled()
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { count: 0, locked: 8 },
    expect.anything()
  )
})

test('stops a hold after the first refused tick', () => {
  vi.useFakeTimers()
  try {
    const change = vi.fn()
    const view = render(wrap(<Stepper label="Guests" value={3} onValueChange={change} />))
    const add = view.getByRole('button', { name: 'Guests +' })
    fireEvent.pointerDown(add)
    vi.advanceTimersByTime(950)
    fireEvent.pointerUp(add)
    fireEvent.click(add)
    expect(change).toHaveBeenCalledExactlyOnceWith(4)
  } finally {
    vi.useRealTimers()
  }
})

test('submits the visible step when live bounds change without proposing an edit', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const scene = (max: number) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="guests">
          <Drawn label="Guests" defaultValue={8} max={max} onValueChange={change} />
        </Field>
      </Form>
    )
  const view = render(scene(NaN))
  expect(view.getByRole('button', { name: 'Guests +' })).toBeEnabled()
  view.rerender(scene(4))
  expect(view.getByText('4')).toBeVisible()
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ guests: 4 }, expect.anything())
  expect(change).not.toHaveBeenCalled()
})

test('an uncontrolled edit is available to Form inside the change callback', () => {
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="guests">
          <Drawn
            label="Guests"
            defaultValue={2}
            onValueChange={() => fireEvent.submit(view.container.querySelector('form')!)}
          />
        </Field>
      </Form>
    )
  )
  fireEvent.click(view.getByRole('button', { name: 'Guests +' }))
  expect(submit).toHaveBeenCalledExactlyOnceWith({ guests: 3 }, expect.anything())
})
