import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Label, useLabelContext } from '@thestralui/ui/components/typography/label/index'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (content: React.ReactNode) => (
  <ThestralUIProvider config={config}>{content}</ThestralUIProvider>
)
function Target({ disabled, onClick }: { disabled?: boolean; onClick(): void }) {
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const label = useLabelContext(target)
  return (
    <div
      ref={setTarget}
      tabIndex={0}
      aria-labelledby={label}
      aria-disabled={disabled}
      role="checkbox"
      onClick={onClick}
    />
  )
}
afterEach(cleanup)

test('clearing htmlFor releases the previous custom control', () => {
  const click = vi.fn()
  const scene = (htmlFor?: string) =>
    wrap(
      <>
        <Label id="caption" htmlFor={htmlFor}>
          Subscribe
        </Label>
        <div id="option" role="checkbox" onClick={click} />
      </>
    )
  const view = render(scene('option'))
  const option = view.getByRole('checkbox')
  expect(option.getAttribute('aria-labelledby')).toBe('caption')
  view.rerender(scene())
  fireEvent.click(view.getByText('Subscribe'))
  expect(click).not.toHaveBeenCalled()
  expect(option.hasAttribute('aria-labelledby')).toBe(false)
})

test('disabled captions and disabled custom controls cannot forward clicks', () => {
  const click = vi.fn()
  const view = render(
    wrap(
      <>
        <Label disabled htmlFor="native">
          Disabled caption
        </Label>
        <input type="checkbox" id="native" />
        <Label>
          <span>Disabled target</span>
          <Target disabled onClick={click} />
        </Label>
      </>
    )
  )
  fireEvent.click(view.getByText('Disabled caption'))
  fireEvent.click(view.getByText('Disabled target'))
  expect(view.container.querySelector('input')!.checked).toBe(false)
  expect(click).not.toHaveBeenCalled()
})

test('only a caption click activates the registered control, leaving its new focus intact', () => {
  const click = vi.fn(() => document.getElementById('next')?.focus())
  const view = render(
    wrap(
      <>
        <Label>
          <span>Enable</span>
          <a href="#help">More</a>
          {createPortal(<span>Elsewhere</span>, document.body)}
          <Target onClick={click} />
        </Label>
        <input id="next" />
      </>
    )
  )
  fireEvent.click(view.getByText('More'))
  fireEvent.click(view.getByText('Elsewhere'))
  expect(click).not.toHaveBeenCalled()
  fireEvent.click(view.getByText('Enable'))
  expect(click).toHaveBeenCalledOnce()
  expect(document.activeElement?.id).toBe('next')
})

test('an implicit HTML label delegates once and permits double-click selection in the editor', () => {
  const press = vi.fn()
  const view = render(
    wrap(
      <Label onPress={press} userSelect="text">
        <span>Enable</span>
        <input type="checkbox" />
      </Label>
    )
  )
  const caption = view.getByText('Enable')
  const input = view.container.querySelector('input')!
  fireEvent.click(caption)
  expect(input.checked).toBe(true)
  expect(press).toHaveBeenCalledOnce()
  for (const element of [caption, input])
    expect(fireEvent.mouseDown(element, { detail: 2 })).toBe(true)
})

test('custom targets and non-label captions activate the named owner', () => {
  const click = vi.fn()
  const view = render(
    wrap(
      <>
        <Label htmlFor="custom">Enable</Label>
        <div role="checkbox" id="custom" onClick={click} />
        <Label render="span" htmlFor="real">
          Check
        </Label>
        <input type="checkbox" id="real" />
      </>
    )
  )
  fireEvent.click(view.getByText('Enable'))
  fireEvent.click(view.getByText('Check'))
  expect(click).toHaveBeenCalledOnce()
  expect(view.container.querySelector('input')!.checked).toBe(true)
})

test('implicit button-backed controls receive exactly one label activation', () => {
  function ButtonTarget({ activate }: { activate(): void }) {
    const [target, setTarget] = useState<HTMLButtonElement | null>(null)
    const label = useLabelContext(target)
    return (
      <button
        type="button"
        role="switch"
        aria-labelledby={label}
        ref={setTarget}
        onClick={activate}
      />
    )
  }
  const activate = vi.fn()
  const view = render(
    wrap(
      <Label>
        <span>Notifications</span>
        <ButtonTarget activate={activate} />
      </Label>
    )
  )
  fireEvent.click(view.getByText('Notifications'))
  expect(activate).toHaveBeenCalledOnce()
})
