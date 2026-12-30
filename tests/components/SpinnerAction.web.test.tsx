import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Spinner } from '@thestralui/ui/components/feedback/spinner/index'
import { render, cleanup, fireEvent } from '@testing-library/react'
import { test, expect, vi, afterEach } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)
test('a spinner action takes one keyboard activation and retains a custom role', () => {
  const onPress = vi.fn()
  const app = render(
    <ThestralUIProvider config={config}>
      <Spinner onPress={onPress} data-testid="spin" />
      <Spinner role="status" data-testid="state" />
    </ThestralUIProvider>
  )
  const button = app.getByTestId('spin')
  expect(button.getAttribute('role')).toBe('button')
  expect(button.tabIndex).toBe(0)
  fireEvent.keyDown(button, { key: 'Enter' })
  expect(onPress).toHaveBeenCalledOnce()
  expect(app.getByTestId('state').getAttribute('role')).toBe('status')
})
