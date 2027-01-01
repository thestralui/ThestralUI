import '@testing-library/jest-dom'
import { fireEvent, render, within } from '@testing-library/react'
import { Breadcrumbs } from '@thestralui/private-ui/breadcrumbs'
import { NavigationSidebar } from '@thestralui/private-ui/navigation-tabs'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('callback breadcrumbs are keyboard links and the current page stays plain text', () => {
  const navigate = vi.fn()
  const app = render(
    <ThestralUIProvider config={config}>
      <Breadcrumbs
        items={[
          { label: 'Library', onPress: navigate },
          { label: 'Maps', onPress: navigate },
        ]}
      />
    </ThestralUIProvider>
  )
  const link = app.getByRole('link', { name: 'Library' })
  expect(link.tabIndex).toBe(0)
  expect(link).not.toHaveAttribute('href')
  fireEvent.keyDown(link, { key: 'Enter' })
  fireEvent.keyUp(link, { key: 'Enter' })
  expect(navigate).toHaveBeenCalledOnce()
  fireEvent.click(link)
  expect(navigate).toHaveBeenCalledTimes(2)
  expect(app.getByText('Maps')).toHaveAttribute('aria-current', 'page')
  expect(app.queryByRole('button')).toBeNull()
})

test('a sidebar announces current destinations without tab or selected semantics', () => {
  const onSelect = vi.fn()
  const sidebar = (selected: string) => (
    <ThestralUIProvider config={config}>
      <NavigationSidebar
        title="Library"
        items={[
          { name: 'shelf', label: 'Shelf', href: '#shelf' },
          { name: 'search', label: 'Search' },
        ]}
        selected={selected}
        onSelect={onSelect}
      />
    </ThestralUIProvider>
  )
  const app = render(sidebar('shelf'))
  const nav = app.getByRole('navigation', { name: 'Library' })
  const link = within(nav).getByRole('link', { name: 'Shelf' })
  expect(link).toHaveAttribute('href', '#shelf')
  expect(link).toHaveAttribute('aria-current', 'page')
  expect(nav.querySelector('[aria-selected], [role=tab]')).toBeNull()
  const action = within(nav).getByRole('button', { name: 'Search' })
  expect(action).not.toHaveAttribute('aria-current')
  fireEvent.click(action)
  expect(onSelect).toHaveBeenCalledWith('search')
  app.rerender(sidebar('search'))
  expect(action).toHaveAttribute('aria-current', 'page')
  expect(link).not.toHaveAttribute('aria-current')
  expect(nav.querySelector('[aria-selected]')).toBeNull()
  fireEvent.click(link, { metaKey: true })
  expect(onSelect).toHaveBeenCalledOnce()
  fireEvent.click(link)
  expect(onSelect).toHaveBeenLastCalledWith('shelf')
})

function RouterLink({ to, ...props }: React.ComponentPropsWithRef<'a'> & { to: string }) {
  return <a {...props} data-router="true" href={to} />
}

test('a router link is the breadcrumb host, including inside the overflow menu', () => {
  const navigate = vi.fn()
  const nativePress = vi.fn()
  const app = render(
    <ThestralUIProvider config={config}>
      <Breadcrumbs
        maxItems={3}
        items={[
          {
            label: 'Home',
            onPress: nativePress,
            href: 'app://home',
            render: <RouterLink to="#home" />,
          },
          {
            label: 'Reading',
            accessibilityLabel: 'Reading list',
            onPress: nativePress,
            render: <RouterLink to="#reading" onClick={navigate} />,
          },
          { label: 'Poetry', href: '#poetry' },
          { label: 'Odes', render: <RouterLink to="#odes" /> },
        ]}
      />
    </ThestralUIProvider>
  )
  const home = app.getByRole('link', { name: 'Home' })
  expect(home).toHaveAttribute('data-router', 'true')
  expect(home).toHaveAttribute('href', '#home')
  expect(home.className).not.toBe('')
  fireEvent.click(home)
  expect(nativePress).not.toHaveBeenCalled()
  expect(app.getByText('Odes')).toHaveAttribute('aria-current', 'page')
  expect(app.queryByRole('link', { name: 'Odes' })).toBeNull()
  const trigger = app.getByRole('button', { name: 'Show more pages' })
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  const choice = app.getByRole('menuitem', { name: 'Reading list' })
  expect(choice).toHaveAttribute('href', '#reading')
  expect(choice).toHaveFocus()
  fireEvent.click(choice)
  expect(navigate).toHaveBeenCalledOnce()
  expect(nativePress).not.toHaveBeenCalled()
  expect(app.queryByRole('menu')).toBeNull()
  expect(trigger).toHaveFocus()
})

test('sidebar router links own navigation and retain the row content and current page', () => {
  const select = vi.fn()
  const navigate = vi.fn()
  const ref = { current: null as React.ComponentRef<'a'> | null }
  const app = render(
    <ThestralUIProvider config={config}>
      <NavigationSidebar
        items={[
          {
            name: 'books',
            label: 'Books',
            accessibilityLabel: 'Book list',
            badge: 3,
            render: <RouterLink ref={ref} to="#books" onClick={navigate} />,
          },
        ]}
        selected="books"
        onSelect={select}
      />
    </ThestralUIProvider>
  )
  const link = app.getByRole('link', { name: 'Book list' })
  expect(ref.current).toBe(link)
  expect(link).toHaveAttribute('href', '#books')
  expect(link).toHaveAttribute('data-router', 'true')
  expect(link).toHaveAttribute('aria-current', 'page')
  expect(link).not.toHaveAttribute('aria-selected')
  expect(link.querySelector('button, a, [role=tab]')).toBeNull()
  expect(within(link).getByText('Books')).toBeVisible()
  expect(within(link).getByText('3')).toBeVisible()
  expect(fireEvent.click(link)).toBe(true)
  expect(navigate).toHaveBeenCalledOnce()
  expect(select).not.toHaveBeenCalled()
})
