import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { Field, Form } from 'thestralui'
import { DataTable, type Column } from 'thestralui/data-table'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

const rows = [
  { id: 'a', name: 'Invoice 10', amount: 90 },
  { id: 'b', name: 'Invoice 2', amount: 18 },
  { id: 'c', name: 'Invoice 3', amount: 18 },
  { id: 'd', name: 'Invoice 11', amount: 45 },
]
type Invoice = (typeof rows)[number]
const columns: Column<Invoice>[] = [
  {
    id: 'name',
    header: 'Invoice',
    text: (row) => row.name,
    pin: 'start',
    sortable: true,
  },
  {
    id: 'amount',
    header: 'Amount',
    text: (row) => String(row.amount),
    renderCell: (row) => <strong>{'$' + row.amount}</strong>,
    compare: (a, b) => a.amount - b.amount,
    pin: 'end',
  },
]
const base = {
  label: 'Invoices',
  testID: 'bills',
  rows,
  columns,
  getRowId: (row: Invoice) => row.id,
  getRowLabel: (row: Invoice) => row.name,
  pageSize: 2,
}
const names = (container: HTMLElement) =>
  [...container.querySelectorAll('tbody tr')].map(
    (node) => node.querySelector('td')?.textContent
  )

test('sorts the complete data before paging, keeps ties stable and resets the page after sorting', () => {
  const events: string[] = []
  const view = render(
    wrap(
      <DataTable
        {...base}
        defaultPage={1}
        onSortChange={(next) => events.push(next?.direction ?? 'unsorted')}
        onPageChange={(page) => events.push('page ' + page)}
      />
    )
  )
  expect(names(view.container)).toEqual(['Invoice 3', 'Invoice 11'])
  const amount = view.getByRole('button', { name: 'Sort by Amount' })
  fireEvent.click(amount)
  expect(events).toEqual(['ascending', 'page 0'])
  expect(names(view.container)).toEqual(['Invoice 2', 'Invoice 3'])
  expect(view.getAllByText('$18')).toHaveLength(2)
  fireEvent.click(amount)
  expect(names(view.container)).toEqual(['Invoice 10', 'Invoice 11'])
  fireEvent.click(amount)
  expect(view.container.querySelector('[aria-sort]')).toBeNull()
  expect(names(view.container)).toEqual(['Invoice 10', 'Invoice 2'])
  fireEvent.click(view.getByRole('button', { name: 'Sort by Invoice' }))
  expect(names(view.container)).toEqual(['Invoice 2', 'Invoice 3'])
})

test('keeps refused sort, page and single selection out of the visible and submitted state', () => {
  const change = vi.fn()
  const sort = vi.fn()
  const page = vi.fn()
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="invoice">
          <Field.Item>
            <Field.Label>Invoices</Field.Label>
            <DataTable
              {...base}
              native
              name="inner"
              selection="single"
              value="a"
              onValueChange={change}
              page={0}
              onPageChange={page}
              sort={null}
              onSortChange={sort}
            />
          </Field.Item>
        </Field>
      </Form>
    )
  )
  fireEvent.click(view.getByRole('radio', { name: 'Select Invoice 2' }))
  fireEvent.click(view.getByTestId('bills-pages-next'))
  fireEvent.click(view.getByRole('button', { name: 'Sort by Amount' }))
  expect(change).toHaveBeenCalledExactlyOnceWith('b')
  expect(page).toHaveBeenCalledExactlyOnceWith(1)
  expect(sort).toHaveBeenCalledExactlyOnceWith({
    column: 'amount',
    direction: 'ascending',
  })
  expect(view.container.querySelector('[aria-sort]')).toBeNull()
  expect(view.getByRole('radio', { name: 'Select Invoice 10' })).toBeChecked()
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ invoice: 'a' }, expect.anything())
})

test('selects only enabled page rows, validates required and preserves the order across pages', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="invoices">
          <DataTable
            {...base}
            selection="multiple"
            required
            isRowDisabled={(row) => row.id === 'd'}
            onValueChange={change}
          />
          <Field.Error />
        </Field>
        <Field name="ignored" disabled>
          <DataTable
            {...base}
            label="Hidden"
            testID="extra"
            selection="single"
            defaultValue="b"
          />
        </Field>
      </Form>
    )
  )
  const form = view.container.querySelector('form')!
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(view.getByTestId('bills-select-b'))
  const all = view.getByTestId('bills-select-page')
  expect(all).toBePartiallyChecked()
  fireEvent.click(all)
  expect(change).toHaveBeenLastCalledWith(['b', 'a'])
  fireEvent.click(view.getByTestId('bills-pages-next'))
  fireEvent.click(view.getByTestId('bills-select-page'))
  expect(change).toHaveBeenLastCalledWith(['b', 'a', 'c'])
  fireEvent.click(view.getByTestId('bills-select-page'))
  expect(change).toHaveBeenLastCalledWith(['b', 'a'])
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { invoices: ['b', 'a'] },
    expect.anything()
  )
})

test('prunes deleted local selections and clamps a shrinking total without emitting navigation', () => {
  const submit = vi.fn()
  const page = vi.fn()
  const scene = (data: Invoice[]) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="invoices">
          <DataTable
            {...base}
            rows={data}
            defaultPage={1}
            onPageChange={page}
            selection="multiple"
            defaultValue={['a', 'c', 'a']}
          />
        </Field>
      </Form>
    )
  const view = render(scene(rows))
  view.rerender(scene(rows.slice(0, 2)))
  expect(view.getByTestId('bills-select-a')).toBeChecked()
  expect(view.queryByTestId('bills-pages-next')).toBeNull()
  expect(page).not.toHaveBeenCalled()
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ invoices: ['a'] }, expect.anything())
})

test('keeps the supplied remote page intact and retains off-page IDs with Arabic digits in RTL', () => {
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="invoices">
          <DataTable
            {...base}
            manual
            rowCount={1000000}
            page={10}
            rows={rows.slice(0, 2)}
            selection="multiple"
            defaultValue={['absent']}
            direction="rtl"
            locale="ar-EG-u-nu-arab"
            sort={{ column: 'amount', direction: 'ascending' }}
          />
        </Field>
      </Form>
    )
  )
  expect(view.getByTestId('bills-range')).toHaveTextContent(/٢١.*٢٢.*١.*٠٠٠.*٠٠٠/)
  expect(view.container.querySelector('tbody tr')).toHaveTextContent('Invoice 10')
  fireEvent.click(view.getByTestId('bills-select-b'))
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { invoices: ['absent', 'b'] },
    expect.anything()
  )
})

test('permits read-only navigation, blocks disabled edits and preserves headers across status changes', () => {
  const change = vi.fn()
  const sort = vi.fn()
  const scene = (disabled: boolean, loading = false, error?: string) =>
    wrap(
      <DataTable
        {...base}
        disabled={disabled}
        readOnly={!disabled}
        selection="single"
        onValueChange={change}
        onSortChange={sort}
        loading={loading}
        error={error}
      />
    )
  const view = render(scene(false))
  fireEvent.click(view.getByTestId('bills-select-b'))
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(view.getByTestId('bills-pages-next'))
  expect(view.getByTestId('bills-select-c')).toBeVisible()
  fireEvent.click(view.getByTestId('bills-sort-amount'))
  expect(sort).toHaveBeenCalledTimes(1)
  view.rerender(scene(true))
  fireEvent.click(view.getByTestId('bills-sort-amount'))
  expect(sort).toHaveBeenCalledTimes(1)
  view.rerender(scene(false, true, 'Offline'))
  expect(view.getAllByText('Offline').length).toBeGreaterThan(0)
  expect(view.queryByText('Loading')).toBeNull()
  expect(view.getByTestId('bills-sort-amount')).toBeVisible()
  view.rerender(scene(false, true))
  expect(view.getAllByText('Loading').length).toBeGreaterThan(0)
  view.rerender(wrap(<DataTable {...base} rows={[]} emptyText="No invoices" />))
  expect(view.getAllByText('No invoices').length).toBeGreaterThan(0)
  expect(view.getByTestId('bills-sort-amount')).toBeVisible()
})

test('keeps explicitly unsortable columns fixed and rejects duplicate identities', () => {
  const view = render(
    wrap(<DataTable {...base} columns={[{ ...columns[1], sortable: false }]} />)
  )
  expect(view.queryByRole('button', { name: 'Sort by Amount' })).toBeNull()
  expect(() => render(wrap(<DataTable {...base} rows={[rows[0], rows[0]]} />))).toThrow(
    /unique nonempty row/
  )
  expect(() =>
    render(wrap(<DataTable {...base} columns={[columns[0], columns[0]]} />))
  ).toThrow(/unique nonempty column/)
})

test('groups radios per table and submits the accepted uncontrolled ID during the change', () => {
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="bill">
          <DataTable
            {...base}
            selection="single"
            onValueChange={() => fireEvent.submit(view.container.querySelector('form')!)}
          />
        </Field>
        <DataTable {...base} testID="other" native selection="single" defaultValue="a" />
      </Form>
    )
  )
  const a = view.getByTestId('bills-select-a')
  const b = view.getByTestId('bills-select-b')
  const other = view.getByTestId('other-select-a')
  expect(a).toHaveAttribute('type', 'radio')
  expect(a.getAttribute('name')).toBeTruthy()
  expect(a.getAttribute('name')).toBe(b.getAttribute('name'))
  expect(other.getAttribute('name')).not.toBe(b.getAttribute('name'))
  fireEvent.click(b)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ bill: 'b' }, expect.anything())
  expect(b).toBeChecked()
  expect(other).toBeChecked()
})
