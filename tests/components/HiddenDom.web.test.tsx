import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { render } from '@testing-library/react'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/visually-hidden'
const config = createThestralUI(getDefaultThestralUIConfig())

test('slotted text retains the visually hidden clip and reveals it on request', () => {
  const scene = (visible: boolean) => (
    <ThestralUIProvider config={config}>
      <VisuallyHidden asChild visible={visible}>
        <span>Details</span>
      </VisuallyHidden>
    </ThestralUIProvider>
  )
  const page = render(scene(false))
  const el = page.getByText('Details')
  expect(getComputedStyle(el).position).toBe('absolute')
  expect(getComputedStyle(el).overflow).toBe('hidden')
  page.rerender(scene(true))
  expect(getComputedStyle(el).overflow).toBe('visible')
})
