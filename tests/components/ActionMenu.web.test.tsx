import { expectPresentationColors } from './presentationColorFixture'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { GlassButton, PopUpButton } from '@thestralui/glass/action'
import { StrictMode, useCallback, useState } from 'react'
import { fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('drawn menus open lazily, navigate a submenu and dispatch its deferred action once', async () => {
  const onPress = vi.fn()
  const load = vi.fn(async () => [{ id: 'share', title: 'Share', onPress }])
  const scene = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <GlassButton
        title="Actions"
        menu={[
          {
            type: 'section',
            id: 'places',
            title: 'Places',
            items: [
              {
                type: 'submenu',
                id: 'more',
                title: 'More',
                items: [{ type: 'deferred', id: 'related', load }],
              },
            ],
          },
        ]}
      />
    </ThestralUIProvider>
  )
  const trigger = scene.getByRole('button', { name: 'Actions' })
  fireEvent.click(trigger)
  expect(await scene.findByText('Places')).toBeTruthy()
  expect(load).not.toHaveBeenCalled()
  fireEvent.click(scene.getByRole('menuitem', { name: /More/ }))
  fireEvent.click(await scene.findByTestId('share'))
  expect(load).toHaveBeenCalledOnce()
  expect(onPress).toHaveBeenCalledOnce()
  expect(scene.queryByRole('menu')).toBeNull()
})

test('drawn popups label selection and leave unavailable options inactive', async () => {
  const select = vi.fn()
  const scene = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <PopUpButton
        value="one"
        onValueChange={select}
        options={[
          { value: 'one', title: 'One' },
          { value: 'two', title: 'Two', disabled: true },
        ]}
      />
    </ThestralUIProvider>
  )
  fireEvent.click(scene.getByRole('button', { name: 'One' }))
  const checked = await scene.findByTestId('one')
  expect(checked.getAttribute('aria-checked')).toBe('true')
  fireEvent.click(scene.getByTestId('two'))
  expect(select).not.toHaveBeenCalled()
  fireEvent.click(checked)
  expect(select).toHaveBeenCalledWith('one')
})

test.each(['light', 'dark'])(
  'drawn menu actions use the %s palette on their button host',
  async (theme) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <GlassButton
          title="Actions"
          menu={[{ id: 'save', title: 'Save', onPress: () => {} }]}
        />
      </ThestralUIProvider>
    )
    fireEvent.click(page.getByRole('button', { name: 'Actions' }))
    const action = await page.findByRole('menuitem', { name: 'Save' })
    expectPresentationColors(action, page.getByText('Save'), theme)
  }
)

test('only the live deferred request starts when an effect replays or a menu disappears', async () => {
  const requests = vi.fn()
  function Menu() {
    const [attempts, setAttempts] = useState(0)
    const load = useCallback(async () => {
      requests()
      setAttempts((value) => value + 1)
      return [{ id: 'ready', title: 'Loaded', onPress: vi.fn() }]
    }, [])
    return (
      <GlassButton
        title={`Requests ${attempts}`}
        menu={[{ type: 'deferred', id: 'remote', load }]}
      />
    )
  }
  const mount = () =>
    render(
      <StrictMode>
        <ThestralUIProvider config={config}>
          <Menu />
        </ThestralUIProvider>
      </StrictMode>
    )
  const first = mount()
  fireEvent.click(first.getByRole('button', { name: 'Requests 0' }))
  first.unmount()
  await Promise.resolve()
  expect(requests).not.toHaveBeenCalled()
  const second = mount()
  try {
    fireEvent.click(second.getByRole('button', { name: 'Requests 0' }))
    expect(await second.findByText('Loaded')).toBeTruthy()
    expect(requests).toHaveBeenCalledOnce()
    expect(second.getByRole('button', { name: 'Requests 1' })).toBeTruthy()
  } finally {
    second.unmount()
  }
})
