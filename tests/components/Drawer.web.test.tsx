import '@testing-library/jest-dom'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { Rating } from 'thestralui/rating'
import { Drawer, type DrawerProps } from 'thestralui/drawer'
import { afterEach, expect, test, vi } from 'vitest'
import { ControlProvider } from './controlFixture'

afterEach(cleanup)

const scene = (props: Partial<DrawerProps>) => (
  <ControlProvider>
    <Drawer
      label="Inbox"
      testID="inbox"
      renderPanel={(close) => (
        <button type="button" onClick={close}>
          Done
        </button>
      )}
      {...props}
    >
      <input aria-label="Draft" />
    </Drawer>
  </ControlProvider>
)

test('a refused opening or dismissal leaves the page mounted', async () => {
  const onOpenChange = vi.fn()
  const view = render(scene({ open: false, onOpenChange }))
  const draft = view.getByLabelText('Draft')
  fireEvent.change(draft, { target: { value: 'Keep me' } })
  fireEvent.click(view.getByRole('button', { name: 'Open Inbox' }))
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(view.queryByText('Done')).toBeNull()
  view.rerender(scene({ open: true, onOpenChange }))
  fireEvent.click(await view.findByText('Done'))
  expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  expect(view.getByText('Done')).toBeVisible()
  view.rerender(scene({ open: false, onOpenChange }))
  await waitFor(() => expect(view.queryByText('Done')).toBeNull())
  expect(view.getByLabelText('Draft')).toBe(draft)
  expect(draft).toHaveValue('Keep me')
})

test('RTL edge drag cancels on Escape and disabled closes the drawer', async () => {
  const onOpenChange = vi.fn()
  const props = { direction: 'rtl' as const, defaultOpen: true, onOpenChange }
  const view = render(scene(props))
  const panel = await view.findByTestId('inbox-panel')
  fireEvent.pointerDown(panel, {
    button: 0,
    isPrimary: true,
    pointerId: 3,
    clientX: 0,
    clientY: 1,
  })
  fireEvent.pointerMove(panel, { pointerId: 3, clientX: 200, clientY: 1 })
  fireEvent.keyDown(panel, { key: 'Escape' })
  fireEvent.pointerUp(panel, { pointerId: 3, clientX: 200, clientY: 1 })
  expect(onOpenChange).not.toHaveBeenCalled()
  view.rerender(scene({ ...props, disabled: true }))
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
  await waitFor(() => expect(view.queryByText('Done')).toBeNull())
})

test('system modal honors backdrop policy and returns focus on Escape', async () => {
  // jsdom supplies dialog markup without the browser top layer.
  const proto = HTMLDialogElement.prototype
  if (!proto.showModal)
    proto.showModal = function () {
      this.open = true
    }
  if (!proto.close)
    proto.close = function () {
      this.open = false
    }
  const view = render(scene({ native: 'web', dismissOnBackdrop: false }))
  const trigger = view.getByRole('button', { name: 'Open Inbox' })
  trigger.focus()
  fireEvent.click(trigger)
  const modal = view.getByRole('dialog', { name: 'Inbox' })
  fireEvent.click(modal)
  expect(modal).toHaveAttribute('open')
  fireEvent(modal, new Event('cancel', { cancelable: true }))
  expect(modal).not.toHaveAttribute('open')
  expect(trigger).toHaveFocus()

  view.rerender(scene({ native: 'web', dismissOnBackdrop: true }))
  fireEvent.click(trigger)
  expect(view.getByRole('heading', { level: 2, name: 'Inbox' })).toBeVisible()
  fireEvent.click(view.getByTestId('inbox-panel'))
  expect(modal).toHaveAttribute('open')
  fireEvent.click(modal)
  expect(modal).not.toHaveAttribute('open')
  expect(trigger).toHaveFocus()
})

test('a drag on a nested editor belongs to that editor only', async () => {
  const dismiss = vi.fn()
  const rate = vi.fn()
  const view = render(
    scene({
      defaultOpen: true,
      onOpenChange: dismiss,
      renderPanel: () => <Rating testID="stars" label="Service" onValueChange={rate} />,
    })
  )
  const track = await view.findByTestId('stars')
  const start = { pointerId: 1, isPrimary: true, button: 0, clientX: 200, clientY: 5 }
  fireEvent.pointerDown(track, start)
  fireEvent.pointerMove(track, { ...start, clientX: 12 })
  fireEvent.pointerUp(track, { ...start, clientX: 12 })
  expect(rate).toHaveBeenCalledExactlyOnceWith(1)
  expect(dismiss).not.toHaveBeenCalled()
  expect(view.getByTestId('inbox-panel')).toBeVisible()
})
