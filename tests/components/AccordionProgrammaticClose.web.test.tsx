import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('closing a focused panel returns focus to its trigger without stealing outside focus', () => {
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <button type="button">Outside</button>
      <Accordion type="single" value={open ? 'a' : ''}>
        <Accordion.Item value="a">
          <Accordion.Trigger>Account</Accordion.Trigger>
          <Accordion.Content>
            <input aria-label="Email" />
          </Accordion.Content>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  page.getByLabelText('Email').focus()
  page.rerender(scene(false))
  expect(document.activeElement).toBe(page.getByText('Account'))
  page.rerender(scene(true))
  page.getByText('Outside').focus()
  page.rerender(scene(false))
  expect(document.activeElement).toBe(page.getByText('Outside'))
})
