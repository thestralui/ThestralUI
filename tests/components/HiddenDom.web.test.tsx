import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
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
