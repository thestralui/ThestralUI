import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { CombinedFormScreen } from '../../apps/harness/src/usecases/CombinedFormScreen'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

beforeEach(() => {
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', Observer)
  vi.stubGlobal('IntersectionObserver', Observer)
})
afterEach(() => {
  cleanup()
  act(() => toast.dismiss())
  vi.unstubAllGlobals()
})

function openReview() {
  render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <PortalProvider shouldAddRootHost>
        <CombinedFormScreen />
      </PortalProvider>
    </ThestralUIProvider>
  )
  fireEvent.click(screen.getByTestId('notifications-tab'))
  const toggle = screen.getByTestId('digest')
  fireEvent.click(toggle)
  expect(toggle.getAttribute('aria-checked')).toBe('true')
  const frequency = screen.getByTestId('frequency')
  fireEvent.keyDown(frequency, { key: 'Enter' })
  fireEvent.keyDown(screen.getByTestId('frequency-Weekly'), { key: 'Enter' })
  fireEvent.click(screen.getByTestId('review'))
  const dialog = screen.getByTestId('review-dialog')
  expect(within(dialog).getByText('Weekly digest')).toBeTruthy()
  return dialog
}

function confirm(dialog: HTMLElement) {
  fireEvent.click(within(dialog).getByTestId('confirm'))
  expect(
    screen.queryAllByText('Preferences saved').length,
    'confirmation must publish the save receipt'
  ).toBeGreaterThan(0)
}

test('reviews edits, confirms submission and displays the saved preferences in a sheet', () => {
  const dialog = openReview()
  fireEvent.click(within(dialog).getByTestId('cancel'))
  expect(screen.queryByTestId('review-dialog')).toBeNull()
  fireEvent.click(screen.getByTestId('review'))
  confirm(screen.getByTestId('review-dialog'))
  fireEvent.click(screen.getByTestId('account-tab'))
  fireEvent.click(screen.getByTestId('saved-details'))
  expect(screen.getByText('Weekly digest')).toBeTruthy()
  fireEvent.click(screen.getByTestId('close-details'))
})

test('rejects a settings screen with a disconnected confirmation button', () => {
  const dialog = openReview()
  dialog.addEventListener('click', (event) => event.stopImmediatePropagation(), {
    capture: true,
    once: true,
  })
  expect(() => confirm(dialog)).toThrow('confirmation must publish the save receipt')
})
