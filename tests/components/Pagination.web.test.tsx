import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { type ReactNode } from 'react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { Pagination } from 'thestralui/pagination'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

test('clamps a shrinking total without notifying the owner and hides trivial ranges', () => {
  const change = vi.fn()
  const scene = (count: number) =>
    wrap(<Pagination label="Orders" page={100} pageCount={count} onPageChange={change} />)
  const view = render(scene(9.9))
  expect(view.getByRole('button', { current: 'page' })).toHaveTextContent('9')
  expect(view.getByRole('button', { name: 'Next page' })).toBeDisabled()
  view.rerender(scene(1))
  expect(view.queryByRole('navigation')).toBeNull()
  view.rerender(scene(0))
  expect(view.queryByRole('navigation')).toBeNull()
  expect(change).not.toHaveBeenCalled()
})

test('renders endpoints once and fills one-page gaps with numbers', () => {
  const view = render(
    wrap(<Pagination label="Orders" defaultPage={3} pageCount={8} visiblePages={3} />)
  )
  expect(view.getAllByRole('button').map((b) => b.textContent)).toEqual([
    '',
    '1',
    '2',
    '3',
    '4',
    '5',
    '8',
    '',
  ])
  expect(view.getAllByTestId('symbol-more')).toHaveLength(1)
  fireEvent.click(view.getByRole('button', { name: 'Next page' }))
  expect(view.getByRole('button', { current: 'page' })).toHaveTextContent('5')
})

test('keeps bounded links, modified clicks and refused requests independent', () => {
  const change = vi.fn()
  const scene = (disabled: boolean) =>
    wrap(
      <Pagination
        native
        label="Articles"
        page={5000}
        pageCount={1e9}
        getHref={(p) => '#' + p}
        onPageChange={change}
        disabled={disabled}
      />
    )
  const view = render(scene(false))
  expect(view.getAllByRole('link').length).toBeLessThanOrEqual(11)
  const next = view.getByRole('link', { name: 'Next page' })
  expect(fireEvent.click(next, { ctrlKey: true })).toBe(true)
  expect(change).not.toHaveBeenCalled()
  expect(fireEvent.click(next)).toBe(true)
  expect(change).toHaveBeenCalledExactlyOnceWith(5001)
  expect(view.getByRole('link', { current: 'page' })).toHaveAttribute('href', '#5000')
  view.rerender(scene(true))
  expect(view.queryByRole('link')).toBeNull()
})

test('mirrors arrows and localizes digits in RTL', () => {
  const view = render(
    wrap(
      <Pagination direction="rtl" locale="ar-EG-u-nu-arab" label="Pages" pageCount={12} />
    )
  )
  expect(view.getByRole('button', { current: 'page' })).toHaveAccessibleName(
    'Page ١ of ١٢'
  )
  fireEvent.click(view.getByTestId('symbol-left'))
  expect(view.getByRole('button', { current: 'page' })).toHaveTextContent('٢')
})

test('restores focus to the new current page only when a focused page disappears', () => {
  const scene = (count: number) =>
    wrap(
      <>
        <button>Outside</button>
        <Pagination label="Orders" page={19} pageCount={count} />
      </>
    )
  const view = render(scene(33))
  view.getByRole('button', { name: 'Go to page 21' }).focus()
  view.rerender(scene(7))
  expect(view.getByRole('button', { current: 'page' })).toHaveFocus()
  const other = view.getByRole('button', { name: 'Outside' })
  other.focus()
  view.rerender(scene(4))
  expect(other).toHaveFocus()
})
