import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Label } from '@thestralui/ui/components/typography/label/index'
import { createPortal } from 'react-dom'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (content: React.ReactNode) => (
  <ThestralUIProvider config={config}>{content}</ThestralUIProvider>
)
afterEach(cleanup)

test('explicit associations respect a slotted htmlFor and an authored accessible name', () => {
  const view = render(
    wrap(
      <>
        <Label asChild id="caption" htmlFor="first">
          <label htmlFor="second">Check</label>
        </Label>
        <input type="checkbox" id="first" />
        <input type="checkbox" id="second" aria-label="Subscribe to news" />
      </>
    )
  )
  fireEvent.click(view.getByText('Check'))
  const [first, second] = view.container.querySelectorAll('input')
  expect(first.checked).toBe(false)
  expect(second.checked).toBe(true)
  expect(first.getAttribute('aria-labelledby')).toBeNull()
  expect(second.getAttribute('aria-labelledby')).toBeNull()
})

test('multiple custom associations keep DOM order across React updates', async () => {
  const scene = (name: string) =>
    wrap(
      <>
        <Label htmlFor="target" id="first">
          One
        </Label>
        <Label htmlFor="target" id="second">
          Two
        </Label>
        <div id="target" aria-labelledby={name} role="textbox" />
      </>
    )
  const view = render(scene('extra'))
  const ids = () => view.getByRole('textbox').getAttribute('aria-labelledby')
  expect(ids()).toBe('first second extra')
  view.rerender(scene('next'))
  await waitFor(() => expect(ids()).toBe('first second next'))
})

test('the target belongs to the caption tree in a shadow root', () => {
  const shadow = document.createElement('aside').attachShadow({ mode: 'open' })
  document.body.append(shadow.host)
  try {
    render(
      wrap(
        <>
          <div id="target" />
          {createPortal(
            <>
              <Label htmlFor="target" id="caption">
                Check
              </Label>
              <div role="checkbox" id="target" />
            </>,
            shadow
          )}
        </>
      )
    )
    expect(document.querySelector('#target')?.getAttribute('aria-labelledby')).toBeNull()
    expect(shadow.getElementById('target')?.getAttribute('aria-labelledby')).toBe(
      'caption'
    )
  } finally {
    shadow.host.remove()
  }
})
