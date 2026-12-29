import '@testing-library/jest-dom'

import { act, fireEvent, render, waitFor, within } from '@testing-library/react'
import { Breadcrumbs, type BreadcrumbsProps } from '@thestralui/private-ui/breadcrumbs'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const items = [
  { label: 'Home', href: '#home' },
  { label: 'Library', href: '#library' },
  { label: 'Patterns', href: '#patterns' },
  { label: 'Navigation', href: '#navigation' },
  { label: 'Breadcrumbs' },
]

function trail(props: BreadcrumbsProps) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Breadcrumbs {...props} />
    </ThestralUIProvider>
  )
}

test('renders ordered ancestors and marks exactly one current page', () => {
  const app = render(trail({ items, accessibilityLabel: 'Page hierarchy' }))
  const nav = app.getByRole('navigation', { name: 'Page hierarchy' })
  const list = within(nav).getByRole('list')
  expect(nav.tagName).toBe('NAV')
  expect(list.tagName).toBe('OL')
  expect([...list.children].map((element) => element.tagName)).toEqual(
    items.map(() => 'LI')
  )
  const entries = within(list).getAllByRole('listitem')
  items.slice(0, -1).forEach((item, index) => {
    expect(
      within(entries[index]).getByRole('link', { name: item.label })
    ).toHaveAttribute('href', item.href)
  })
  expect(list.querySelectorAll('[aria-current]')).toHaveLength(1)
  expect(within(entries[4]).getByText('Breadcrumbs')).toHaveAttribute(
    'aria-current',
    'page'
  )
  expect(within(entries[4]).queryByRole('link')).toBeNull()
  expect(app.queryByRole('button')).toBeNull()
})

test('reveals hidden pages in order and restores focus when dismissed', async () => {
  const onPress = vi.fn()
  const pages = items.map((item) =>
    item.label === 'Patterns' ? { label: 'Patterns', onPress } : item
  )
  const app = render(
    trail({ items: pages, maxItems: 3, overflowLabel: 'More ancestors' })
  )
  const trigger = app.getByRole('button', { name: 'More ancestors' })
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(app.queryByText('Library')).toBeNull()
  expect(app.queryByText('Navigation')).toBeNull()
  expect(app.getByRole('link', { name: 'Home' })).toBeVisible()
  expect(app.getByText('Breadcrumbs')).toHaveAttribute('aria-current', 'page')

  act(() => trigger.focus())
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  const choices = within(app.getByRole('menu')).getAllByRole('menuitem')
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  expect(choices.map((choice) => choice.textContent)).toEqual([
    'Library',
    'Patterns',
    'Navigation',
  ])
  expect(choices[0]).toHaveAttribute('href', '#library')
  await waitFor(() => expect(choices[0]).toHaveFocus())
  fireEvent.keyDown(choices[0], { key: 'ArrowDown' })
  await waitFor(() => expect(choices[1]).toHaveFocus())
  fireEvent.keyDown(choices[1], { key: 'Escape' })
  expect(app.queryByRole('menu')).toBeNull()
  await waitFor(() => expect(trigger).toHaveFocus())
  expect(onPress).not.toHaveBeenCalled()

  fireEvent.pointerDown(trigger, { button: 0, pointerType: 'mouse' })
  fireEvent.pointerUp(trigger, { button: 0, pointerType: 'mouse' })
  fireEvent.click(trigger)
  fireEvent.click(app.getByRole('menuitem', { name: 'Patterns' }))
  expect(onPress).toHaveBeenCalledOnce()
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(app.queryByRole('menu')).toBeNull()
})

test('mirrors decorative separators while preserving link order in RTL', () => {
  const short = [items[0], items[1], items[4]]
  const app = render(trail({ items: short, dir: 'ltr' }))
  for (const separator of app.getAllByTestId('symbol-right')) {
    expect(separator).toHaveAttribute('aria-hidden', 'true')
  }
  app.rerender(trail({ items: short, dir: 'rtl' }))
  const nav = app.getByRole('navigation')
  expect(nav).toHaveAttribute('dir', 'rtl')
  const separators = within(nav).getAllByTestId('symbol-left')
  expect(separators).toHaveLength(short.length - 1)
  for (const separator of separators)
    expect(separator).toHaveAttribute('aria-hidden', 'true')
  expect(
    within(nav)
      .getAllByRole('link')
      .map((link) => link.textContent)
  ).toEqual(['Home', 'Library'])
})

test('dismisses the overflow on tabbing away and on an outside pointer press', async () => {
  const app = render(
    <>
      {trail({ items, maxItems: 3 })}
      <button type="button">After trail</button>
    </>
  )
  const trigger = app.getByRole('button', { name: 'Show more pages' })
  const outside = app.getByRole('button', { name: 'After trail' })
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  const choice = app.getByRole('menuitem', { name: 'Library' })
  await waitFor(() => expect(choice).toHaveFocus())
  fireEvent.keyDown(choice, { key: 'Tab' })
  act(() => outside.focus())
  await waitFor(() => expect(app.queryByRole('menu')).toBeNull())
  expect(outside).toHaveFocus()
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  expect(app.getByRole('menu')).toBeVisible()
  fireEvent.pointerDown(outside, { button: 0, pointerType: 'mouse' })
  await waitFor(() => expect(app.queryByRole('menu')).toBeNull())
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

test('updates the current page and collapses only after five entries by default', () => {
  const app = render(trail({ items: [] }))
  expect(app.queryByRole('navigation')).toBeNull()

  app.rerender(trail({ items: items.slice(0, 1) }))
  const nav = app.getByRole('navigation', { name: 'Breadcrumbs' })
  expect(within(nav).getAllByRole('listitem')).toHaveLength(1)
  expect(within(nav).getByText('Home')).toHaveAttribute('aria-current', 'page')
  expect(within(nav).queryByRole('link')).toBeNull()

  app.rerender(trail({ items }))
  expect(within(nav).getAllByRole('listitem')).toHaveLength(5)
  expect(within(nav).queryByRole('button')).toBeNull()

  app.rerender(trail({ items: [...items, { label: 'Usage', href: '#usage' }] }))
  expect(within(nav).getAllByRole('listitem')).toHaveLength(5)
  expect(within(nav).getByRole('button', { name: 'Show more pages' })).toHaveAttribute(
    'aria-expanded',
    'false'
  )
  expect(within(nav).queryByText('Library')).toBeNull()
  expect(within(nav).getByRole('link', { name: 'Home' })).toBeVisible()
  const current = within(nav).getByText('Usage')
  expect([...nav.querySelectorAll('[aria-current]')]).toEqual([current])
  expect(current).toHaveAttribute('aria-current', 'page')
  expect(within(nav).queryByRole('link', { name: 'Usage' })).toBeNull()
})
