import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, render, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('the mounted live region announces updates to the same toast and survives dismissal', async () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast toasterId="web-live" duration={Infinity}>
        <Toast.Viewport label="Updates" portalToRoot={false}>
          <Toast.List />
        </Toast.Viewport>
      </Toast>
    </ThestralUIProvider>
  )
  const host = () => view.getByRole('region', { name: /Updates/ })
  const region = host()
  const id = 'editor'
  try {
    expect(region.getAttribute('aria-live')).toBe('polite')
    act(() => {
      toast.info('Saved', { id, toasterId: 'web-live' })
    })
    const message = within(region).getByRole('status')
    expect(message.getAttribute('aria-live')).toBe('polite')
    expect(message.textContent).toContain('Saved')
    act(() => {
      toast.error('Failed to save', { id, toasterId: 'web-live' })
    })
    expect(within(region).getByRole('alert')).toBe(message)
    expect(message.getAttribute('aria-live')).toBe('assertive')
    expect(message.textContent).toContain('Failed to save')
    act(() => toast.dismiss(id))
    await waitFor(() => expect(within(region).queryByRole('alert')).toBeNull())
    expect(host()).toBe(region)
    expect(region.getAttribute('aria-live')).toBe('polite')
  } finally {
    view.unmount()
  }
})
