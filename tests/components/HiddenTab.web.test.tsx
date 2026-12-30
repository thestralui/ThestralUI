import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import { fireEvent } from '@testing-library/react'
const config = createThestralUI(getDefaultThestralUIConfig())

test('keyboard focus on a clipped child makes its target visible', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <VisuallyHidden>
        <button type="button">Skip</button>
      </VisuallyHidden>
    </ThestralUIProvider>
  )
  const target = page.getByRole('button')
  fireEvent.focusIn(target)
  expect(getComputedStyle(target.parentElement!).overflow).toBe('visible')
  fireEvent.focusOut(target)
  expect(getComputedStyle(target.parentElement!).overflow).toBe('hidden')
})
