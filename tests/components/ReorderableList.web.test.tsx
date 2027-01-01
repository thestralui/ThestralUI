import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { type ReactNode } from 'react'
import { Field, Form } from 'thestralui'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

import { ReorderableList, type ReorderableListProps } from 'thestralui/reorderable-list'

const defaults: ReorderableListProps<string> = {
  label: 'Playlist',
  testID: 'mix',
  items: ['North', 'West', 'East'],
  getKey: (item) => item,
  getLabel: (item) => item,
  renderItem: (item) => <span>{item}</span>,
}

test('moves only accepted orders, announces once and submits one normalized array', () => {
  const submit = vi.fn()
  const request = vi.fn()
  const moved = vi.fn()
  const scene = (items: string[]) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="tracks">
          <Field.Item>
            <Field.Label>Playlist</Field.Label>
            <ReorderableList
              {...defaults}
              items={items}
              defaultValue={['West', 'West', 'unknown']}
              onValueChange={request}
              onMove={moved}
            />
          </Field.Item>
        </Field>
      </Form>
    )
  const view = render(scene(['North', 'West', 'East', 'North']))
  expect(view.getAllByRole('listitem')).toHaveLength(3)
  expect(view.getByLabelText('Move West up')).toBeDisabled()
  fireEvent.click(view.getByLabelText('Move West down'))
  expect(request).toHaveBeenCalledExactlyOnceWith(['North', 'West', 'East'])
  expect(moved).toHaveBeenCalledExactlyOnceWith('West', 0, 1)
  expect(view.getByRole('status')).toHaveTextContent('West, position 2 of 3')
  view.rerender(scene(['West', 'East', 'New']))
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { tracks: ['West', 'East', 'New'] },
    expect.anything()
  )
  view.rerender(scene(['North', 'West', 'East', 'New']))
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenLastCalledWith(
    { tracks: ['West', 'East', 'New', 'North'] },
    expect.anything()
  )
  expect(request).toHaveBeenCalledTimes(1)
})

test('a refused move never announces and loading or read-only ends pickup', () => {
  const request = vi.fn()
  const moved = vi.fn()
  const scene = (props: Partial<ReorderableListProps<string>>) =>
    wrap(
      <ReorderableList
        {...defaults}
        value={defaults.items}
        native="web"
        onMove={moved}
        onValueChange={request}
        {...props}
      />
    )
  const view = render(scene({}))
  fireEvent.click(view.getByLabelText('Move North down'))
  expect(moved).not.toHaveBeenCalled()
  expect(request).toHaveBeenCalledExactlyOnceWith(['West', 'North', 'East'])
  expect(view.getByRole('status')).toBeEmptyDOMElement()
  view.rerender(scene({ loading: true, error: 'Disconnected' }))
  expect(view.getByRole('alert')).toHaveTextContent('Disconnected')
  expect(view.queryByTestId('mix-handle-North')).toBeNull()
  view.rerender(scene({ readOnly: true }))
  expect(view.queryByRole('button')).toBeNull()
  expect(view.getAllByRole('listitem')).toHaveLength(3)
})

test('keyboard moves cancel on Escape and stale drops cannot move refreshed data', () => {
  const request = vi.fn()
  const scene = (items: readonly string[]) =>
    wrap(<ReorderableList {...defaults} items={items} onValueChange={request} />)
  const view = render(scene(defaults.items))
  const pickup = () => view.getByTestId('mix-handle-North').querySelector('button')!
  const target = () => view.getByTestId('mix-handle-East').querySelector('button')!
  fireEvent.click(pickup())
  expect(target()).toHaveTextContent('Drop here')
  fireEvent.keyDown(pickup(), { key: 'Escape' })
  expect(pickup()).toHaveTextContent('Move')
  const transfer = new Map<string, string>()
  const dataTransfer = {
    setData: (key: string, value: string) => transfer.set(key, value),
    getData: (key: string) => transfer.get(key),
  }
  fireEvent.dragStart(view.getByTestId('mix-handle-North'), { dataTransfer })
  view.rerender(scene([...defaults.items, 'New']))
  fireEvent.drop(view.getByTestId('mix-handle-East'), { dataTransfer })
  expect(request).not.toHaveBeenCalled()
  fireEvent.click(pickup())
  fireEvent.click(target())
  expect(request).toHaveBeenCalledExactlyOnceWith(['West', 'East', 'North', 'New'])
})

test('a large RTL collection pins a moving item and speaks localized positions', () => {
  const items = Array.from({ length: 2000 }, (_, i) => String(i))
  const view = render(
    wrap(
      <ReorderableList
        {...defaults}
        items={items}
        direction="rtl"
        locale="hi-IN-u-nu-deva"
      />
    )
  )
  expect(view.getAllByRole('listitem').length).toBeLessThan(25)
  fireEvent.click(view.getByLabelText('Move 0 down'))
  expect(view.getByRole('status')).toHaveTextContent(/२ of २,०००/)
  fireEvent.click(view.getByTestId('mix-next'))
  expect(view.getByTestId('mix-row-51')).toContainElement(
    document.activeElement as HTMLElement
  )
})
