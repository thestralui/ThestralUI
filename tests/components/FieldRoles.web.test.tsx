import { cleanup, render } from '@testing-library/react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { H1, Spinner } from 'thestralui'
import { Form } from '@thestralui/ui/components/forms/form/index'
import { afterEach, expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)
test('form callback refs can return cleanup functions', () => {
  const cleanupRef = vi.fn()
  const attach = vi.fn(() => cleanupRef)
  const screen = render(
    <ThestralUIProvider config={config}>
      <Form ref={attach} />
    </ThestralUIProvider>
  )
  screen.unmount()
  expect(cleanupRef).toHaveBeenCalledOnce()
  expect(attach).toHaveBeenCalledOnce()
})

test('an explicit accessibility role overrides a default heading or spinner role', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <H1 accessibilityRole="link">Title</H1>
      <Spinner accessibilityRole="image" />
    </ThestralUIProvider>
  )
  expect.soft(screen.getByText('Title').getAttribute('role')).toBe('link')
  expect(screen.getByRole('img')).toBeTruthy()
})
