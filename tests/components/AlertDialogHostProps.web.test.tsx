import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test.each([false, true])(
  'an alert with a mounted description resolves the ID before validation (forceUnmount=%s)',
  async (forceUnmount) => {
    const warn = vi.spyOn(console, 'warn')
    const error = vi.spyOn(console, 'error')
    const view = render(
      <ThestralUIProvider config={config}>
        <AlertDialog open>
          <AlertDialog.Portal>
            <AlertDialog.Content forceUnmount={forceUnmount}>
              <AlertDialog.Title selectionColor="red">Details</AlertDialog.Title>
              <AlertDialog.Description selectionColor="blue" textAlignVertical="bottom">
                Saved
              </AlertDialog.Description>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog>
      </ThestralUIProvider>
    )
    const alert = await view.findByRole('alertdialog')
    await new Promise((resolve) => {
      requestAnimationFrame(resolve)
    })
    expect(alert.getAttribute('aria-describedby')).toBe(view.getByText('Saved').id)
    expect(alert.hasAttribute('forceUnmount')).toBe(false)
    expect(view.getByText('Saved').hasAttribute('textAlignVertical')).toBe(false)
    expect([...warn.mock.calls, ...error.mock.calls].flat().join(' ')).not.toMatch(
      /requires a description|textAlignVertical|selectionColor|forceUnmount/
    )
  }
)
