import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Slot, ThestralUIProvider, View } from 'thestralui/styling'
import { Image } from '@thestralui/ui/components/media/image/index'
import { AlertDialog, Fieldset, Form } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const scene = (children: React.ReactNode) => (
  <ThestralUIProvider config={config} defaultTheme="light">
    {children}
  </ThestralUIProvider>
)
afterEach(cleanup)

test('a disabled fieldset blocks both browser submission and custom form triggers', () => {
  const submit = vi.fn()
  const form = (disabled: boolean) =>
    scene(
      <Form onSubmit={submit}>
        <Fieldset disabled={disabled}>
          <input name="secret" defaultValue="text" />
          <Form.Trigger>Save</Form.Trigger>
        </Fieldset>
      </Form>
    )
  const view = render(form(true))
  const input = view.getByRole('textbox') as HTMLInputElement
  expect(input.matches(':disabled')).toBe(true)
  expect(new FormData(input.form!).has('secret')).toBe(false)
  fireEvent.click(view.getByText('Save'))
  expect(submit).not.toHaveBeenCalled()
  view.rerender(form(false))
  expect(input.matches(':disabled')).toBe(false)
  expect(new FormData(input.form!).get('secret')).toBe('text')
  fireEvent.click(view.getByText('Save'))
  expect(submit).toHaveBeenCalledOnce()
})

test('the browser image owns its source and an adjacent overlay owns the caption', () => {
  const view = render(
    scene(
      <Image src="/photo.png" alt="Lake" width={120} height={60}>
        <span>Caption</span>
      </Image>
    )
  )
  const image = view.getByRole('img', { name: 'Lake' })
  expect(image.getAttribute('src')).toBe('/photo.png')
  expect(image.childNodes).toHaveLength(0)
  expect(image.parentElement?.contains(view.getByText('Caption'))).toBe(true)
})

test('slot style arrays preserve nested layout and allow the child to override width', () => {
  const page = render(
    scene(
      <Slot style={[{ width: 8 }, [{ height: 23 }]]}>
        <button type="button" style={{ width: 7 }}>
          Submit
        </button>
      </Slot>
    )
  )
  const button = page.getByRole('button')
  expect(button.style.width).toBe('7px')
  expect(button.style.height).toBe('23px')
})

test('a DOM child keeps its click when Slot maps the owner press', () => {
  const calls: string[] = []
  const page = render(
    scene(
      <Slot onPress={() => calls.push('owner')}>
        <button type="button" onClick={() => calls.push('child')}>
          Open
        </button>
      </Slot>
    )
  )
  fireEvent.click(page.getByRole('button'))
  expect(calls).toEqual(['child', 'owner'])
})

test('keyboard activation preserves the slotted child key handler', () => {
  const keyDown = vi.fn()
  const press = vi.fn()
  const page = render(
    scene(
      <View asChild onPress={press}>
        <div tabIndex={0} onKeyDown={keyDown}>
          Open
        </div>
      </View>
    )
  )
  const target = page.getByText('Open')
  target.focus()
  for (const key of ['Enter', ' ']) {
    fireEvent.keyDown(target, { key })
    fireEvent.keyUp(target, { key })
  }
  expect(keyDown).toHaveBeenCalledTimes(2)
  expect(press).toHaveBeenCalledTimes(2)
})

test('a rendered button can prevent the owner action just like a slotted button', () => {
  const owner = vi.fn()
  const target = vi.fn((event: React.MouseEvent) => event.preventDefault())
  const view = render(
    scene(
      <View onPress={owner} render={<button type="button" onClick={target} />}>
        Save
      </View>
    )
  )
  fireEvent.click(view.getByRole('button'))
  expect(target).toHaveBeenCalledOnce()
  expect(owner).not.toHaveBeenCalled()
})

test('the disabled slot owner governs both the action and its accessibility state', () => {
  const activate = vi.fn()
  const view = render(
    scene(
      <View asChild disabled onPress={activate}>
        <button type="button" disabled={false} aria-disabled={false} onClick={activate}>
          Remove
        </button>
      </View>
    )
  )
  const target = view.getByRole('button')
  fireEvent.click(target)
  expect(activate).not.toHaveBeenCalled()
  expect(target.matches(':disabled')).toBe(true)
  expect(target.getAttribute('aria-disabled')).toBe('true')
})

test('a slotted button can veto form submission', () => {
  const submit = vi.fn()
  const view = render(
    scene(
      <Form onSubmit={submit}>
        <Form.Trigger asChild>
          <button type="button" onClick={(event) => event.preventDefault()}>
            Save
          </button>
        </Form.Trigger>
      </Form>
    )
  )
  fireEvent.click(view.getByRole('button'))
  expect(submit).not.toHaveBeenCalled()
})

test('drawn alert content attaches the dialog role to its slotted host', () => {
  const view = render(
    scene(
      <AlertDialog open>
        <AlertDialog.Content asChild>
          <section>
            <AlertDialog.Title>Remove?</AlertDialog.Title>
            <AlertDialog.Description>This cannot be undone.</AlertDialog.Description>
            <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
          </section>
        </AlertDialog.Content>
      </AlertDialog>
    )
  )
  expect(view.getByRole('alertdialog').tagName).toBe('SECTION')
})

test('a browser render callback can spread the owner props without a second click', () => {
  const press = vi.fn()
  const view = render(
    scene(
      <View onPress={press} render={(props) => <button {...props} type="button" />}>
        Save
      </View>
    )
  )
  fireEvent.click(view.getByRole('button'))
  expect(press).toHaveBeenCalledOnce()
})
