import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { useState, type ReactNode } from 'react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { Field, Form } from 'thestralui'
import { Combobox } from 'thestralui/combobox'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

const people = [
  { value: 'a', label: 'Alex', keywords: ['design'] },
  { value: 'b', label: 'Alex', keywords: ['research'] },
  { value: 'c', label: 'Charlie', disabled: true },
  { value: 'd', label: 'Dina' },
]
const base = {
  label: 'People',
  options: people,
  presentation: 'inline' as const,
  defaultOpen: true,
}

test('selects duplicate labels by ID, skips disabled rows and submits no query', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="owner">
          <Field.Item>
            <Field.Label>People</Field.Label>
            <Combobox {...base} required name="private" onValueChange={change} />
            <Field.Error />
          </Field.Item>
        </Field>
      </Form>
    )
  )
  const input = view.getByRole('combobox')
  const form = view.container.querySelector('form')!
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  expect(input).toHaveFocus()
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(change).toHaveBeenCalledExactlyOnceWith('b')
  expect(input).toHaveValue('Alex')
  expect(input).toHaveAttribute('aria-expanded', 'false')
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ owner: 'b' }, expect.anything())
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(change).toHaveBeenLastCalledWith('d')
})

test('retains ordered IDs, a missing label and a refused edit in a typed form', () => {
  const change = vi.fn()
  const submit = vi.fn()
  const scene = (options: typeof people) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="people">
          <Combobox
            {...base}
            multiple
            options={options}
            value={['d', 'a', 'd']}
            onValueChange={change}
          />
        </Field>
        <Field name="ignored" disabled>
          <Combobox {...base} multiple defaultValue={['a']} />
        </Field>
      </Form>
    )
  const view = render(scene(people))
  fireEvent.click(view.getByRole('button', { name: 'Remove Dina' }))
  expect(change).toHaveBeenCalledExactlyOnceWith(['a'])
  view.rerender(scene(people.slice(0, 2)))
  expect(view.getByRole('button', { name: 'Remove Dina' })).toBeVisible()
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { people: ['d', 'a'] },
    expect.anything()
  )
})

test('defers keyword filtering and Enter until composition ends in RTL', () => {
  const query = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Combobox
        {...base}
        direction="rtl"
        native
        onQueryChange={query}
        onValueChange={change}
      />
    )
  )
  const input = view.getByRole('combobox')
  fireEvent.compositionStart(input)
  fireEvent.change(input, { target: { value: 'RESEARCH' } })
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
  expect(change).not.toHaveBeenCalled()
  expect(query).not.toHaveBeenCalled()
  fireEvent.compositionEnd(input, { target: { value: 'RESEARCH' } })
  expect(view.getAllByRole('option')).toHaveLength(1)
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(change).toHaveBeenCalledExactlyOnceWith('b')
  expect(query).toHaveBeenLastCalledWith('')
})

test('bounds ten thousand results, pins the active option and requests the last page once', () => {
  const options = Array.from({ length: 10000 }, (_, i) => ({
    value: 'id' + i,
    label: 'Person ' + i,
  }))
  const end = vi.fn()
  const active = vi.fn()
  const view = render(
    wrap(
      <Combobox
        {...base}
        options={options}
        multiple
        onActiveChange={active}
        onEndReached={end}
      />
    )
  )
  const input = view.getByRole('combobox')
  expect(view.getAllByRole('option').length).toBeLessThan(30)
  fireEvent.keyDown(input, { key: 'End' })
  const last = view.getByRole('option', { name: 'Person 9999' })
  expect(input).toHaveAttribute('aria-activedescendant', last.id)
  expect(last).toHaveAttribute('aria-setsize', '10000')
  expect(active).toHaveBeenLastCalledWith('id9999')
  fireEvent.keyDown(input, { key: 'Enter' })
  fireEvent.keyDown(input, { key: 'Backspace' })
  expect(view.getByRole('button', { name: 'Remove Person 9999' })).toHaveFocus()
  expect(end).toHaveBeenCalledTimes(1)
})

test('manual results respect loading, error and read-only while preserving unknown IDs', () => {
  const change = vi.fn()
  const scene = (loading: boolean, error?: string) =>
    wrap(
      <Combobox
        {...base}
        readOnly
        multiple
        value={['old']}
        selectedLabel={() => 'Previous'}
        query="zz"
        filter="manual"
        loading={loading}
        error={error}
        onValueChange={change}
      />
    )
  const view = render(scene(true, 'Offline'))
  expect(view.getByText('Offline')).toBeVisible()
  expect(view.queryByRole('option')).toBeNull()
  view.rerender(scene(true))
  expect(view.getByText('Loading')).toBeVisible()
  view.rerender(scene(false))
  fireEvent.click(view.getAllByRole('option')[0])
  expect(change).not.toHaveBeenCalled()
  expect(view.getByText('Previous')).toBeVisible()
})

test('rejects duplicate option IDs at authoring time', () => {
  expect(() =>
    render(wrap(<Combobox {...base} options={[people[0], people[0]]} />))
  ).toThrow(/unique nonempty/)
})

test('connects a portaled listbox to one focused editor and returns to the selected label', async () => {
  const change = vi.fn()
  const active = vi.fn()
  const view = render(
    wrap(
      <Combobox
        label="Owner"
        options={people}
        onValueChange={change}
        onActiveChange={active}
      />
    )
  )
  const input = view.getByRole('combobox')
  fireEvent.focus(input)
  const list = await view.findByRole('listbox')
  expect(input).toHaveAttribute('aria-controls', list.id)
  const option = view.getByRole('option', { name: 'Dina' })
  fireEvent.mouseDown(option)
  fireEvent.click(option)
  expect(change).toHaveBeenCalledExactlyOnceWith('d')
  expect(input).toHaveValue('Dina')
  expect(input).toHaveAttribute('aria-expanded', 'false')
  expect(active).toHaveBeenLastCalledWith(null)
})

test('owner refusal keeps query, selection and visibility independent', () => {
  const change = vi.fn()
  const edit = vi.fn()
  const show = vi.fn()
  const view = render(
    wrap(
      <Combobox
        {...base}
        defaultOpen={undefined}
        open
        query="research"
        value="d"
        onValueChange={change}
        onQueryChange={edit}
        onOpenChange={show}
      />
    )
  )
  const input = view.getByRole('combobox')
  fireEvent.change(input, { target: { value: 'draft' } })
  expect(input).toHaveValue('research')
  expect(edit).toHaveBeenCalledExactlyOnceWith('draft')
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(change).toHaveBeenCalledExactlyOnceWith('b')
  expect(edit).toHaveBeenLastCalledWith('')
  expect(show).toHaveBeenCalledExactlyOnceWith(false)
  expect(input).toHaveAttribute('aria-expanded', 'true')
  expect(input).toHaveValue('research')
})

test('retains the label when clearing a manual query drops that result in the same event', () => {
  function Remote() {
    const [query, search] = useState('din')
    return (
      <Combobox
        {...base}
        options={query ? [people[3]] : []}
        query={query}
        filter="manual"
        onQueryChange={search}
      />
    )
  }
  const view = render(wrap(<Remote />))
  const editor = view.getByRole('combobox')
  fireEvent.keyDown(editor, { key: 'Enter' })
  expect(editor).toHaveValue('Dina')
  fireEvent.click(view.getByRole('button', { name: 'Clear' }))
  expect(editor).toHaveValue('')
})

test('keeps one focus session when Backspace enters a token and leaves on final blur', async () => {
  const enter = vi.fn()
  const exit = vi.fn()
  const view = render(
    wrap(
      <>
        <Combobox {...base} multiple defaultValue={['d']} onFocus={enter} onBlur={exit} />
        <button>Outside</button>
      </>
    )
  )
  const editor = view.getByRole('combobox')
  editor.focus()
  fireEvent.keyDown(editor, { key: 'Backspace' })
  await Promise.resolve()
  expect(view.getByRole('button', { name: 'Remove Dina' })).toHaveFocus()
  expect(enter).toHaveBeenCalledTimes(1)
  expect(exit).not.toHaveBeenCalled()
  view.getByRole('button', { name: 'Outside' }).focus()
  await Promise.resolve()
  expect(exit).toHaveBeenCalledTimes(1)
})

test('keeps the chosen text available for copying in read-only mode', () => {
  const change = vi.fn()
  const view = render(
    wrap(<Combobox {...base} readOnly value="d" onValueChange={change} />)
  )
  const editor = view.getByRole('combobox')
  fireEvent.keyDown(editor, { key: 'Home' })
  fireEvent.keyDown(editor, { key: 'Enter' })
  expect(editor).toHaveValue('Dina')
  expect(change).not.toHaveBeenCalled()
})
