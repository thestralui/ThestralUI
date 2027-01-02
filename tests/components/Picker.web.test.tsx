import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Field, Form } from 'thestralui'
import { Picker, type PickerOption } from 'thestralui/picker'
import { Picker as Drawn } from 'thestralui/picker/same-style'
import { afterEach, expect, test, vi } from 'vitest'
import { connectSnap as connectNativeSnap } from '../../packages/platforms/native/src/rendering/snap'
import { pickerOptions } from '../../packages/ui/src/components/forms/select/picker.model'
import { wrap } from './controlFixture'

const seats: readonly PickerOption[] = [
  { label: 'Aisle', value: 'a' },
  { label: 'Middle', value: 'm', disabled: true },
  { label: 'Window', value: 'w' },
  { label: 'No preference', value: 'any' },
]

afterEach(cleanup)

test('duplicate and empty option keys are authoring errors', () => {
  expect(
    pickerOptions([...seats, ...seats, { value: '', label: 'Choose' }], false)
  ).toEqual(seats)
  expect(() => pickerOptions([...seats, { value: 'w', label: 'Other' }])).toThrow()
  expect(() => pickerOptions([{ value: '', label: 'Choose' }])).toThrow()
})

test('a refused choice leaves the accepted key in Form', () => {
  const change = vi.fn()
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="seat">
          <Field.Item>
            <Field.Label>Seat</Field.Label>
            <Picker
              native="web"
              testID="seat"
              label="Seat"
              options={seats}
              name="inner"
              required
              value="a"
              onValueChange={change}
            />
          </Field.Item>
        </Field>
        <Field name="saved">
          <Picker native label="Saved" readOnly options={seats} defaultValue="w" />
        </Field>
        <Field name="excluded" disabled>
          <Picker native label="Excluded" options={seats} />
        </Field>
      </Form>
    )
  )
  const select = view.getByTestId('seat')
  expect(select).toHaveDisplayValue('Aisle')
  fireEvent.change(select, { target: { value: 'm' } })
  expect(change).not.toHaveBeenCalled()
  fireEvent.change(select, { target: { value: 'w' } })
  expect(change).toHaveBeenCalledExactlyOnceWith('w')
  expect(select).toHaveValue('a')
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { seat: 'a', saved: 'w' },
    expect.anything()
  )
})

test('a removed selection returns by key without an edit', () => {
  const change = vi.fn()
  const scene = (options: readonly PickerOption[]) =>
    wrap(
      <Picker
        native={['web']}
        label="Seat"
        options={options}
        value="w"
        onValueChange={change}
      />
    )
  const view = render(scene(seats))
  expect(view.getByRole('combobox')).toHaveDisplayValue('Window')
  view.rerender(scene(seats.filter((option) => option.value !== 'w')))
  expect(view.getByRole('combobox')).toHaveDisplayValue('Select an option')
  view.rerender(scene([]))
  expect(view.container).toHaveTextContent('Nothing here')
  view.rerender(scene([{ value: 'w', label: 'Fenêtre' }, ...seats.slice(0, 2)]))
  expect(view.getByRole('combobox')).toHaveDisplayValue('Fenêtre')
  expect(change).not.toHaveBeenCalled()
})

test('the wheel mirrors arrows and announces localized positions', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <Drawn
        label="المقعد"
        presentation="wheel"
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        options={seats}
        onValueChange={change}
      />
    )
  )
  const wheel = view.getByRole('spinbutton')
  expect(wheel).toHaveAttribute('aria-valuetext', expect.stringContaining('١'))
  for (const key of ['ArrowLeft', 'ArrowRight', 'End', 'Home', 'w']) {
    fireEvent.keyDown(wheel, { key })
  }
  expect(change.mock.calls).toEqual([['w'], ['a'], ['any'], ['a'], ['w']])
  expect(wheel).toHaveAttribute('aria-valuetext', expect.stringContaining('٣'))
  expect(wheel).toHaveAttribute('aria-valuenow', '3')
})

test('loading and error keep the accepted summary and suspend choices', () => {
  const change = vi.fn()
  const scene = (loading: boolean, error?: string) =>
    wrap(
      <Picker
        native
        label="Seat"
        testID="summary"
        options={loading ? [] : seats}
        value="w"
        onValueChange={change}
        loading={loading}
        error={error}
      />
    )
  const view = render(scene(false))
  view.rerender(scene(true))
  expect(view.getByTestId('summary')).toHaveTextContent('Window')
  expect(view.getByText('Loading')).toBeVisible()
  expect(view.queryByRole('combobox')).toBeNull()
  view.rerender(scene(true, 'Seats unavailable'))
  expect(view.getByRole('alert')).toHaveTextContent('Seats unavailable')
  expect(view.queryByText('Loading')).toBeNull()
  expect(view.getByTestId('summary')).toHaveTextContent('Window')
  view.rerender(scene(false))
  expect(view.getByRole('combobox')).toHaveValue('w')
  expect(change).not.toHaveBeenCalled()
})

test('large wheel jumps to the last enabled choice with a bounded row count', () => {
  const options = Array.from({ length: 5000 }, (_, i) => ({
    value: 'route-' + i,
    label: 'Line ' + i,
    testID: 'route-' + i,
    disabled: i === 0 || i === 4999,
  }))
  const change = vi.fn()
  const view = render(
    wrap(
      <Picker
        native={false}
        label="Route"
        presentation="wheel"
        options={options}
        onValueChange={change}
      />
    )
  )
  const wheel = view.getByRole('spinbutton')
  expect(wheel).toHaveAttribute('aria-valuenow', '2')
  expect(change).not.toHaveBeenCalled()
  fireEvent.keyDown(wheel, { key: 'End' })
  expect(change).toHaveBeenCalledExactlyOnceWith('route-4998')
  expect(view.getByTestId('route-4998')).toHaveTextContent('Line 4998')
  expect(view.getAllByTestId(/^route-/).length).toBeLessThanOrEqual(15)
  fireEvent.keyDown(wheel, { key: 'ArrowDown' })
  expect(change).toHaveBeenCalledTimes(1)
})

test('platform wheel and inline choices keep unavailable rows disabled', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <>
        <Picker native label="Seat" options={seats} presentation="wheel" />
        <Picker
          native
          label="Return seat"
          options={seats}
          presentation="inline"
          onValueChange={change}
        />
      </>
    )
  )
  expect(view.getByRole('listbox')).toHaveValue('a')
  expect(view.getByRole('option', { name: 'Middle' })).toBeDisabled()
  expect(view.getByRole('radio', { name: 'Middle' })).toBeDisabled()
  fireEvent.click(view.getByRole('radio', { name: 'Window' }))
  expect(change).toHaveBeenCalledExactlyOnceWith('w')
  expect(view.getByRole('radio', { name: 'Window' })).toBeChecked()
})

test('a scroll that finishes before release settles once, ignoring corrections', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <Drawn
        label="Seat"
        testID="wheel"
        presentation="wheel"
        options={seats}
        onValueChange={change}
      />
    )
  )
  const scroll = view.getByTestId('wheel-scroll')
  fireEvent.pointerDown(scroll)
  scroll.scrollTop = 91
  fireEvent.scroll(scroll)
  fireEvent(scroll, new Event('scrollend'))
  expect(change).not.toHaveBeenCalled()
  fireEvent.pointerUp(scroll)
  fireEvent.scroll(scroll)
  fireEvent(scroll, new Event('scrollend'))
  expect(change).toHaveBeenCalledExactlyOnceWith('w')
})

test('an unavailable key is unselected in Form and returns after a reload', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const scene = (options: readonly PickerOption[]) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="seat">
          <Picker
            native
            label="Seat"
            defaultValue="w"
            options={options}
            onValueChange={change}
          />
        </Field>
      </Form>
    )
  const view = render(scene(seats))
  view.rerender(scene(seats.slice(0, 2)))
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenLastCalledWith({ seat: '' }, expect.anything())
  view.rerender(scene(seats))
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenLastCalledWith({ seat: 'w' }, expect.anything())
  expect(change).not.toHaveBeenCalled()
})

test('a windowed inline list pins the active option before keyboard selection', () => {
  const options = Array.from({ length: 5000 }, (_, i) => ({
    label: 'Route ' + i,
    value: String(i),
    testID: 'route-' + i,
    disabled: i === 4999,
  }))
  const change = vi.fn()
  const view = render(
    wrap(
      <Drawn
        label="Trip"
        presentation="inline"
        options={options}
        onValueChange={change}
      />
    )
  )
  const list = view.getByRole('listbox')
  fireEvent.keyDown(list, { key: 'End' })
  const last = view.getByTestId('route-4998')
  expect(list).toHaveAttribute('aria-activedescendant', last.id)
  expect(last).toHaveAttribute('aria-setsize', '5000')
  expect(last).toHaveAttribute('aria-posinset', '4999')
  expect(view.getAllByRole('option').length).toBeLessThan(25)
  expect(change).not.toHaveBeenCalled()
  fireEvent.keyDown(list, { key: 'Enter' })
  expect(change).toHaveBeenCalledExactlyOnceWith('4998')
})

test('drawn inline choices skip disabled rows and keep a declined selection', () => {
  const change = vi.fn()
  const view = render(
    wrap(
      <Drawn
        label="Seat"
        presentation="inline"
        options={seats}
        value="a"
        onValueChange={change}
      />
    )
  )
  const aisle = view.getByRole('radio', { name: 'Aisle' })
  const windowSeat = view.getByRole('radio', { name: 'Window' })
  fireEvent.click(view.getByRole('radio', { name: 'Middle' }))
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(windowSeat)
  expect(change).toHaveBeenCalledExactlyOnceWith('w')
  expect(aisle).toHaveAttribute('aria-checked', 'true')
  expect(windowSeat).toHaveAttribute('aria-checked', 'false')
})

test('a missing key stays unselected while loading', () => {
  const submit = vi.fn()
  const scene = (loading: boolean) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="seat">
          <Picker native label="Seat" options={seats} value="gone" loading={loading} />
        </Field>
      </Form>
    )
  const view = render(scene(false))
  view.rerender(scene(true))
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ seat: '' }, expect.anything())
})

test('native keyboard scrolling settles without a drag and ignores corrections', () => {
  vi.useFakeTimers()
  const move = vi.fn()
  const settle = vi.fn()
  const scrollTo = vi.fn()
  const snap = connectNativeSnap({ scrollTo }, move, settle, {
    horizontal: true,
    direction: 'rtl',
    range: () => 400,
  })
  const event = (x: number) => ({ nativeEvent: { contentOffset: { x, y: 0 } } })
  try {
    snap.moveTo(100)
    expect(scrollTo).toHaveBeenCalledWith({ x: 300, animated: false })
    snap.onScroll?.(event(299.75))
    expect(move).not.toHaveBeenCalled()
    snap.onScroll?.(event(245))
    vi.advanceTimersByTime(75)
    snap.onScroll?.(event(200))
    vi.advanceTimersByTime(99)
    expect(settle).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(settle.mock.calls).toEqual([[200]])
    snap.onMomentumScrollEnd?.(event(200))
    snap.onScroll?.(event(180))
    snap.moveTo(200)
    snap.onScroll?.(event(200))
    vi.runAllTimers()
    expect(settle).toHaveBeenCalledTimes(1)
    snap.onScrollBeginDrag?.()
    snap.onScroll?.(event(120))
    vi.advanceTimersByTime(150)
    expect(settle).toHaveBeenCalledTimes(1)
    snap.onScrollEndDrag?.(event(110))
    snap.onMomentumScrollEnd?.(event(100))
    expect(settle.mock.calls).toEqual([[200], [300]])
    snap.dispose()
    snap.onScroll?.(event(0))
    vi.runAllTimers()
    expect(settle).toHaveBeenCalledTimes(2)
  } finally {
    snap.dispose()
    vi.useRealTimers()
  }
})
