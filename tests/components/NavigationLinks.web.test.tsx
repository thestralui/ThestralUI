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
