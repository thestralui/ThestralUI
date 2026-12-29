import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)

function openMenu(withContent = true) {
  const onOpenChange = vi.fn()
  const scene = (trigger = true, content = withContent) => (
    <ThestralUIProvider config={config}>
      <Menu onOpenChange={onOpenChange}>
        {trigger && (
          <Menu.Trigger asChild>
            <button type="button">Actions</button>
          </Menu.Trigger>
        )}
        {content && (
          <Menu.Content>
            <Menu.Item>Item</Menu.Item>
          </Menu.Content>
        )}
      </Menu>
    </ThestralUIProvider>
  )
  const view = render(scene())
  const trigger = view.getByRole('button')
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  expect(onOpenChange).toHaveBeenCalledWith(true)
  return { view, scene, trigger, onOpenChange }
}

test('removing the active trigger closes its panel', async () => {
  const { view, scene, onOpenChange } = openMenu()
  view.rerender(scene(false))
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
})

test('switching shared triggers sends one controlled open request per switch', () => {
  const change = vi.fn()
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Menu open={open} modal={false} onOpenChange={change}>
        <Menu.Trigger asChild>
          <button type="button">First</button>
        </Menu.Trigger>
        <Menu.Trigger asChild>
          <button type="button">Second</button>
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item>Copy</Menu.Item>
        </Menu.Content>
      </Menu>
    </ThestralUIProvider>
  )
  const view = render(scene(false))
  const [first, second] = view.getAllByRole('button')
  fireEvent.keyDown(first, { key: 'ArrowDown' })
  view.rerender(scene(true))
  expect(first.getAttribute('aria-expanded')).toBe('true')
  for (const next of [second, first]) {
    change.mockClear()
    fireEvent.keyDown(next, { key: 'ArrowDown' })
    expect(next.getAttribute('aria-expanded')).toBe('true')
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
  }
})

test('aria-disabled alone blocks pointer and keyboard selection', () => {
  const blocked = vi.fn()
  const available = vi.fn()
  // JavaScript callers can also supply the serialized DOM attribute.
  const attributes: Record<string, string> = { 'aria-disabled': 'true' }
  const view = render(
    <ThestralUIProvider config={config}>
      <Menu open modal={false}>
        <Menu.Trigger asChild>
          <button type="button">Actions</button>
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item {...attributes} onSelect={blocked}>
            Delete
          </Menu.Item>
          <Menu.Item aria-disabled onSelect={blocked}>
            Archive
          </Menu.Item>
          <Menu.Item onSelect={available}>Copy</Menu.Item>
        </Menu.Content>
      </Menu>
    </ThestralUIProvider>
  )
  const items = view.getAllByRole('menuitem')
  expect(items).toHaveLength(3)
  for (const item of items) {
    fireEvent.click(item)
    fireEvent.keyDown(item, { key: 'Enter' })
    fireEvent.keyDown(item, { key: ' ' })
  }
  expect(blocked).not.toHaveBeenCalled()
  expect(available).toHaveBeenCalledTimes(3)
})

test.each(['Escape', 'outside press'])(
  '%s dismisses a menu awaiting asynchronous content',
  (action) => {
    const { onOpenChange } = openMenu(false)
    if (action === 'Escape') fireEvent.keyDown(document, { key: 'Escape' })
    else fireEvent.pointerDown(document.body)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  }
)

test('removing open content restores focus to the activating trigger', async () => {
  const { view, scene, trigger } = openMenu()
  const item = view.getByRole('menuitem')
  item.focus()
  expect(document.activeElement).toBe(item)
  view.rerender(scene(true, false))
  await waitFor(() => expect(document.activeElement).toBe(trigger))
})
