import '@testing-library/jest-dom'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { type ReactNode } from 'react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { CommandPalette } from 'thestralui/command-palette'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

test('runs an enabled command once after focus returns and allows a repeat', async () => {
  const focus = vi.fn()
  const disabled = vi.fn()
  const commands = [
    { label: 'Unavailable', value: 'no', disabled: true, run: disabled },
    {
      label: 'Find invoice',
      value: 'find',
      keywords: ['billing'],
      run: () => focus(document.activeElement),
    },
  ]
  const view = render(wrap(<CommandPalette label="Actions" commands={commands} />))
  const trigger = view.getByRole('button', { name: 'Actions' })
  for (let i = 1; i <= 2; i++) {
    fireEvent.click(trigger)
    const editor = await view.findByRole('combobox')
    expect(editor).toHaveValue('')
    fireEvent.keyDown(editor, { key: 'Enter' })
    await waitFor(() => expect(focus).toHaveBeenCalledTimes(i))
    expect(focus).toHaveBeenLastCalledWith(trigger)
  }
  expect(disabled).not.toHaveBeenCalled()
})

test('does not run a refused command or replay it on a later owner close', async () => {
  const run = vi.fn()
  const change = vi.fn()
  const scene = (open: boolean) =>
    wrap(
      <CommandPalette
        native
        label="Actions"
        open={open}
        onOpenChange={change}
        commands={[{ label: 'Home', value: 'home', run }]}
      />
    )
  const view = render(scene(true))
  const editor = await view.findByRole('combobox')
  fireEvent.change(editor, { target: { value: 'hom' } })
  fireEvent.click(await view.findByRole('option'))
  await waitFor(() => expect(change).toHaveBeenCalledExactlyOnceWith(false))
  expect(run).not.toHaveBeenCalled()
  expect(editor).toHaveValue('hom')
  expect(view.getByRole('option', { name: 'Home' })).toBeVisible()
  view.rerender(scene(false))
  await waitFor(() => expect(view.queryByRole('dialog')).toBeNull())
  expect(run).not.toHaveBeenCalled()
})

test('uses a scoped shortcut, rejects stale options and dismisses in two stages in RTL', async () => {
  const run = vi.fn()
  const scene = (loading = false) =>
    wrap(
      <CommandPalette
        label="أوامر"
        direction="rtl"
        loading={loading}
        commands={[{ label: 'Open', value: 'open', run }]}
      />
    )
  const view = render(scene())
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
  const input = await view.findByRole('combobox')
  expect(view.getByRole('listbox')).toBeVisible()
  view.rerender(scene(true))
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(run).not.toHaveBeenCalled()
  fireEvent.keyDown(input, { key: 'Escape' })
  await waitFor(() => expect(view.queryByRole('listbox')).toBeNull())
  expect(view.getByRole('dialog')).toBeVisible()
  fireEvent.keyDown(input, { key: 'Escape' })
  await waitFor(() => expect(view.queryByRole('dialog')).toBeNull())
})

test('disabled commands cannot open the palette by keyboard', () => {
  const change = vi.fn()
  const view = render(
    wrap(<CommandPalette label="Actions" disabled commands={[]} onOpenChange={change} />)
  )
  fireEvent.keyDown(window, { key: 'k', metaKey: true })
  expect(change).not.toHaveBeenCalled()
  expect(view.queryByRole('dialog')).toBeNull()
})
