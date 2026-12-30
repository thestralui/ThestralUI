import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Form } from '@thestralui/ui/components/forms/form/index'
import { Collapsible } from '@thestralui/ui/components/data-display/collapsible/index'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import {
  ToastCloseFrame,
  ToastActionFrame,
} from '@thestralui/ui/components/overlays/toast/toast-item-frame'
import { createPortal } from 'react-dom'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
function mount(children: React.ReactNode) {
  return render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)
}
afterEach(cleanup)

test('a stable form ref stays attached while its contents change', () => {
  const ref = vi.fn()
  const scene = (caption: string) => (
    <ThestralUIProvider config={config}>
      <Form ref={ref}>{caption}</Form>
    </ThestralUIProvider>
  )
  const page = render(scene('Create'))
  const form = page.container.querySelector('form')
  expect(form).toBeInstanceOf(HTMLFormElement)
  page.rerender(scene('Edit'))
  expect(ref).toHaveBeenCalledExactlyOnceWith(form)
  page.unmount()
  expect(ref).toHaveBeenLastCalledWith(null)
})

test('a React portal cannot submit its parent form', () => {
  const outer = vi.fn(),
    inner = vi.fn()
  mount(
    <Form onSubmit={outer}>
      {createPortal(<Form onSubmit={inner} id="inner" />, document.body)}
    </Form>
  )
  fireEvent.submit(document.querySelector('#inner')!)
  expect(inner).toHaveBeenCalledOnce()
  expect(outer).not.toHaveBeenCalled()
})

test('a named control cannot shadow requestSubmit', () => {
  const submit = vi.fn()
  const page = mount(
    <Form onSubmit={submit}>
      <input name="requestSubmit" />
      <Form.Trigger>Send</Form.Trigger>
    </Form>
  )
  const form = page.container.querySelector('form')!
  // jsdom does not expose named controls as form properties.
  Object.defineProperty(form, 'requestSubmit', {
    value: form.elements.namedItem('requestSubmit'),
  })
  fireEvent.click(page.getByText('Send'))
  expect(submit).toHaveBeenCalledOnce()
})

test('implicit submission follows the visible trigger and honors its cancellation', () => {
  const submit = vi.fn(),
    press = vi.fn((e: { preventDefault(): void }) => e.preventDefault())
  const page = mount(
    <Form onSubmit={submit}>
      <input name="a" />
      <input name="b" />
      <Form.Trigger onPress={press}>Send</Form.Trigger>
    </Form>
  )
  const submitter = page.container.querySelector('button[type=submit]')!
  expect(submitter).toBeTruthy()
  fireEvent.click(submitter)
  expect(press).toHaveBeenCalledOnce()
  expect(submit).not.toHaveBeenCalled()
})

test('disclosures, toggles, dialogs and toast commands are not submit buttons', () => {
  const view = mount(
    <form>
      <Collapsible>
        <Collapsible.Trigger>More</Collapsible.Trigger>
      </Collapsible>
      <ToggleGroup type="single">
        <ToggleGroup.Item value="one">One</ToggleGroup.Item>
      </ToggleGroup>
      <Dialog>
        <Dialog.Trigger>Open</Dialog.Trigger>
        <Dialog.Close>Close</Dialog.Close>
      </Dialog>
      <ToastCloseFrame>Dismiss</ToastCloseFrame>
      <ToastActionFrame>Action</ToastActionFrame>
    </form>
  )
  expect(Array.from(view.container.querySelectorAll('button'), (b) => b.type)).toEqual(
    Array(6).fill('button')
  )
})

test('a native-style trigger hint supplies the submit button description on web', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Form>
        <Form.Trigger accessibilityHint="Publish this article">Save</Form.Trigger>
      </Form>
    </ThestralUIProvider>
  )
  expect(page.getByRole('button').getAttribute('aria-description')).toBe(
    'Publish this article'
  )
})
