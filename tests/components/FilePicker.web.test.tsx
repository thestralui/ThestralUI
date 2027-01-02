import '@testing-library/jest-dom'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { Field, Form } from 'thestralui'
import { FilePicker, type PickedAsset, type PickResult } from 'thestralui/file-picker'
import { afterEach, expect, test, vi } from 'vitest'
import { wrap } from './controlFixture'

afterEach(cleanup)

const file = (
  name: string,
  bytes: number | null = 0,
  mimeType: string | null = 'application/pdf'
): PickedAsset => ({
  id: name,
  source: 'device',
  uri: 'content://provider/' + name,
  name,
  bytes,
  mimeType,
  kind: 'file',
})
const picked = (...assets: PickedAsset[]): PickResult => ({ status: 'picked', assets })
test('submits one ordered array and never publishes a refused replacement', async () => {
  const submit = vi.fn()
  const change = vi.fn()
  const value = [file('first'), file('second')]
  const choose = vi.fn(async () => picked(file('replacement')))
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="receipts">
          <Field.Item>
            <Field.Label>Receipts</Field.Label>
            <FilePicker
              native={false}
              label="Receipts"
              value={value}
              name="inner"
              multiple
              choose={choose}
              onValueChange={change}
            />
          </Field.Item>
        </Field>
        <Field name="locked">
          <FilePicker readOnly label="Locked" defaultValue={value} />
        </Field>
        <Field name="omitted" disabled>
          <FilePicker label="Omitted" required />
        </Field>
      </Form>
    )
  )
  fireEvent.click(view.getByRole('button', { name: 'Receipts' }))
  await waitFor(() =>
    expect(change).toHaveBeenCalledExactlyOnceWith([file('replacement')])
  )
  expect(choose).toHaveBeenCalledExactlyOnceWith({ types: ['*/*'], limit: 10 })
  expect(view.queryByText(/replacement/)).toBeNull()
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { receipts: value, locked: value },
    expect.anything()
  )
})

test('validates the whole selection in count, type and size order', async () => {
  const change = vi.fn(),
    error = vi.fn(),
    cancel = vi.fn()
  const unknown = file('unknown', null, null)
  const choose = vi
    .fn()
    .mockResolvedValueOnce(picked(unknown, unknown, unknown))
    .mockResolvedValueOnce(picked(file('huge', 12), unknown))
    .mockResolvedValueOnce(picked(file('unreadable', null)))
    .mockResolvedValueOnce({ status: 'cancelled' })
    .mockResolvedValueOnce(picked(file('empty', 0, 'APPLICATION/PDF;version=1')))
  const view = render(
    wrap(
      <FilePicker
        label="Files"
        locale="ar-EG"
        direction="rtl"
        multiple
        maxFiles={2}
        accept={['Application/*']}
        maxBytesPerFile={10}
        onValueChange={change}
        onError={error}
        choose={choose}
        onCancel={cancel}
        defaultValue={[file('original')]}
      />
    )
  )
  const open = () =>
    act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'Files' }))
    })
  for (const code of ['count', 'type', 'size']) {
    await open()
    expect(error).toHaveBeenLastCalledWith(expect.objectContaining({ code }))
    expect(view.getByText(/original/)).toBeVisible()
  }
  await open()
  expect(cancel).toHaveBeenCalledOnce()
  expect(change).not.toHaveBeenCalled()
  await open()
  expect(change).toHaveBeenCalledOnce()
  expect(view.getByText(/empty/)).toBeVisible()
})

test('discards a late choice after an owner edit or disable', async () => {
  const change = vi.fn()
  const { promise, resolve } = Promise.withResolvers<PickResult>()
  const scene = (value: readonly PickedAsset[], disabled = false) =>
    wrap(
      <FilePicker
        label="Files"
        value={value}
        choose={() => promise}
        disabled={disabled}
        onValueChange={change}
      />
    )
  const view = render(scene([]))
  fireEvent.click(view.getByRole('button', { name: 'Files' }))
  view.rerender(scene([file('updated')]))
  await act(async () => resolve(picked(file('late'))))
  expect(change).not.toHaveBeenCalled()
  expect(view.getByText(/updated/)).toBeVisible()
  view.rerender(scene([], true))
  expect(view.getByRole('button', { name: 'Files' })).toBeDisabled()
})

test('removing the last required attachment directs Form validation to the chooser', () => {
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="docs">
          <FilePicker label="Files" required defaultValue={[file('last.pdf')]} />
          <Field.Error />
        </Field>
      </Form>
    )
  )
  fireEvent.click(view.getByRole('button', { name: /Remove .*last.pdf/ }))
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).not.toHaveBeenCalled()
  expect(view.getByRole('button', { name: 'Files' })).toHaveFocus()
})

test('onBlur validates the accepted controlled array on removal', () => {
  function Controlled() {
    const [value, setValue] = useState<readonly PickedAsset[]>([file('last.pdf')])
    return (
      <Field name="docs" validationMode="onBlur">
        <FilePicker required label="Files" value={value} onValueChange={setValue} />
        <Field.Error />
      </Field>
    )
  }
  const view = render(wrap(<Controlled />))
  fireEvent.click(view.getByRole('button', { name: /Remove .*last.pdf/ }))
  expect(view.getByRole('button', { name: 'Files' })).toHaveAttribute(
    'aria-invalid',
    'true'
  )
})

test('ignores second launches and discards disabled and unmounted completions', async () => {
  const change = vi.fn(),
    cancel = vi.fn()
  const first = Promise.withResolvers<PickResult>(),
    second = Promise.withResolvers<PickResult>()
  const choose = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const scene = (disabled = false) =>
    wrap(
      <FilePicker
        label="Files"
        choose={choose}
        disabled={disabled}
        onValueChange={change}
        onCancel={cancel}
      />
    )
  const view = render(scene())
  const trigger = view.getByRole('button', { name: 'Files' })
  fireEvent.click(trigger)
  fireEvent.click(trigger)
  expect(choose).toHaveBeenCalledOnce()
  view.rerender(scene(true))
  view.rerender(scene())
  fireEvent.click(trigger)
  await act(async () => first.resolve(picked(file('late'))))
  expect(change).not.toHaveBeenCalled()
  view.unmount()
  await act(async () => second.resolve({ status: 'cancelled' }))
  expect(cancel).not.toHaveBeenCalled()
})

test('shows friendly type hints and localized file sizes without changing the filters', () => {
  const view = render(
    wrap(
      <FilePicker
        label="Receipts"
        locale="en-US"
        native={false}
        accept={['application/pdf']}
        defaultValue={[file('Invoice.pdf', 1532)]}
      />
    )
  )
  expect(view.getByText(/PDF$/)).toBeVisible()
  expect(view.getByText('1.5 kB')).toBeVisible()
  expect(view.getByText('1.5 kB')).toHaveAttribute('dir', 'auto')
  expect(view.container.querySelector('input[type=file]')).toHaveAttribute(
    'accept',
    'application/pdf'
  )
})
