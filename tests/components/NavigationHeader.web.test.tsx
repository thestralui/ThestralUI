import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  NavigationBar,
  NavigationSearchField,
  NavigationStack,
  NavigationStackProvider,
  NavigationToolbar,
  type NavigationStackHosts as StackBindings,
} from '@thestralui/private-ui/navigation-stack'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { expect, test, vi } from 'vitest'

type NavigationStackHosts = Extract<StackBindings, { Navigator: unknown }>

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('each wide route hosts its own toolbar actions beside its title and moves them back on resize', async () => {
  let width = 1440
  const viewport = vi
    .spyOn(document.documentElement, 'clientWidth', 'get')
    .mockImplementation(() => width)
  const pay = vi.fn()
  const Host = ({ layout }: ComponentProps<NavigationStackHosts['Navigator']>) => (
    <>
      {['Venue', 'Settings'].map((title) => (
        <section key={title}>
          {layout!({
            children: (
              <>
                <NavigationBar title={title} />
                <article data-testid={title + '-footer'}>
                  <NavigationToolbar
                    groups={[[{ id: title, label: title + ' action', onPress: pay }]]}
                  />
                </article>
              </>
            ),
          })}
        </section>
      ))}
    </>
  )
  const hosts: NavigationStackHosts = {
    Navigator: Host,
    Header: NavigationBar,
    Toolbar: NavigationToolbar,
    Search: NavigationSearchField,
    useIsFirstRoute: () => true,
    useIsFocused: () => true,
  }
  const page = render(
    <ThestralUIProvider config={config}>
      <NavigationStackProvider value={hosts}>
        <NavigationStack />
      </NavigationStackProvider>
    </ThestralUIProvider>
  )
  try {
    act(() => window.dispatchEvent(new Event('resize')))
    for (const title of ['Venue', 'Settings']) {
      const heading = page.getByRole('heading', { name: title })
      expect(heading.style.direction).toBe('inherit')
      expect(heading.querySelector('bdi')?.textContent).toBe(title)
      const action = page.getByRole('button', { name: title + ' action' })
      await waitFor(() => expect(heading.parentElement?.contains(action)).toBe(true))
      expect(page.getAllByRole('button', { name: title + ' action' })).toHaveLength(1)
      fireEvent.click(action)
    }
    expect(pay).toHaveBeenCalledTimes(2)
    width = 393
    act(() => window.dispatchEvent(new Event('resize')))
    await waitFor(() =>
      expect(
        page
          .getByTestId('Venue-footer')
          .contains(page.getByRole('button', { name: 'Venue action' }))
      ).toBe(true)
    )
    expect(page.getAllByRole('button', { name: 'Venue action' })).toHaveLength(1)
    expect(page.getByRole('heading', { name: 'Venue' }).querySelector('bdi')).toBeNull()
  } finally {
    page.unmount()
    viewport.mockRestore()
  }
})

test('a toolbar portrait has bounded decorative media and recovers when the profile changes', () => {
  const select = vi.fn()
  const bar = (uri: string) => (
    <ThestralUIProvider config={config}>
      <NavigationBar
        title="Area"
        trailing={[
          {
            id: 'profile',
            label: 'Mina Reed',
            portrait: { uri, initials: 'MR' },
            onPress: select,
          },
        ]}
      />
    </ThestralUIProvider>
  )
  const page = render(bar('/mina.jpg'))
  try {
    const button = page.getByRole('button', { name: 'Mina Reed' })
    const photo = button.querySelector('img')!
    expect([photo.width, photo.height, photo.alt, photo.style.pointerEvents]).toEqual([
      32,
      32,
      '',
      'none',
    ])
    fireEvent.error(photo)
    expect(button.textContent).toContain('MR')
    page.rerender(bar('/new-photo.jpg'))
    expect(button.querySelector('img')?.getAttribute('src')).toBe('/new-photo.jpg')
    fireEvent.click(button)
    expect(select).toHaveBeenCalledOnce()
  } finally {
    page.unmount()
  }
})
