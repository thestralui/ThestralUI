import { cleanup, render } from '@testing-library/react'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { Form } from '@thestralui/form'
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
