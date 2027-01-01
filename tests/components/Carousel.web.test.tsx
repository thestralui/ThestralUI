import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { Carousel } from 'thestralui/carousel'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

const props = {
  label: 'Places',
  testID: 'gallery',
  items: ['A', 'B', 'C'],
  getKey: (item: string) => item,
  getLabel: (item: string) => item,
  renderItem: (item: string) => <button>{item}</button>,
}
test('preserves the selected key across reordering and ignores duplicate keys', () => {
  const change = vi.fn()
  const scene = (items: string[]) =>
    wrap(
      <Carousel
        {...props}
        items={items}
        defaultPage={1}
        locale="ar-EG-u-nu-arab"
        direction="rtl"
        onPageChange={change}
      />
    )
  const view = render(scene(['A', 'B', 'B', 'C']))
  expect(view.getByRole('button', { name: 'B' })).toBeVisible()
  expect(view.getByTestId('gallery-caption')).toHaveTextContent('٢ of ٣')
  view.rerender(scene(['B', 'A', 'C']))
  expect(view.getByTestId('gallery-caption')).toHaveTextContent('١ of ٣')
  expect(change).not.toHaveBeenCalled()
  fireEvent.keyDown(view.getByTestId('gallery-viewport'), { key: 'ArrowLeft' })
  expect(change).toHaveBeenCalledExactlyOnceWith(1)
  expect(view.getByRole('button', { name: 'A' })).toBeVisible()
  fireEvent.keyDown(view.getByRole('button', { name: 'A' }), { key: 'End' })
  expect(change).toHaveBeenCalledTimes(1)
})

test('restores a refused movement and blocks stale navigation', () => {
  const change = vi.fn()
  const items = Array.from({ length: 500 }, (_, i) => String(i))
  const scene = (extra = {}) =>
    wrap(
      <Carousel
        {...props}
        native="web"
        page={250}
        items={items}
        onPageChange={change}
        {...extra}
      />
    )
  const view = render(scene())
  expect(view.getByTestId('gallery-viewport').querySelectorAll('button')).toHaveLength(3)
  fireEvent.click(view.getByTestId('gallery-next'))
  expect(change).toHaveBeenCalledExactlyOnceWith(251)
  expect(view.getByRole('button', { name: '250' })).toBeVisible()
  view.rerender(scene({ disabled: true }))
  fireEvent.keyDown(view.getByTestId('gallery-viewport'), { key: 'End' })
  expect(change).toHaveBeenCalledTimes(1)
  view.rerender(scene({ error: 'Unavailable', loading: true }))
  expect(view.queryByTestId('gallery-viewport')).toBeNull()
  expect(view.getByTestId('gallery-caption')).toHaveTextContent('Unavailable')
  view.rerender(scene({ items: ['A'] }))
  expect(view.queryByTestId('gallery-next')).toBeNull()
})

test('keeps the viewport inert outside the active slide and recovers the nearest survivor', () => {
  const scene = (items: string[]) =>
    wrap(<Carousel {...props} defaultPage={2} items={items} />)
  const view = render(scene(['A', 'B', 'C', 'D']))
  const viewport = view.getByTestId('gallery-viewport')
  expect(viewport.querySelectorAll('[inert]')).toHaveLength(2)
  view.rerender(scene(['D', 'A']))
  expect(view.getByRole('button', { name: 'A' })).toBeVisible()
  view.rerender(scene([]))
  expect(view.getByTestId('gallery-caption')).toHaveTextContent('Nothing here')
  view.rerender(scene(['B', 'A', 'D']))
  expect(view.getByRole('button', { name: 'A' })).toBeVisible()
})
