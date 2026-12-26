import { cleanup, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Tabs } from '@thestralui/tabs'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('the list announces its own orientation and hides inactive force-mounted panels', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
  const page = render(
    <ThestralUIProvider config={config} disableInjectCSS>
      <Tabs defaultValue="current">
        <Tabs.List orientation="vertical">
          <Tabs.Tab value="current">Current</Tabs.Tab>
          <Tabs.Tab value="other">Other</Tabs.Tab>
        </Tabs.List>
        <Tabs.Content value="other" forceMount>
          Unselected
        </Tabs.Content>
      </Tabs>
    </ThestralUIProvider>
  )
  expect(page.getByRole('tablist').getAttribute('aria-orientation')).toBe('vertical')
  expect(page.getByText('Unselected').hidden).toBe(true)
  expect(page.queryByRole('tabpanel')).toBeNull()
})

test('slotted tabs register the actual host IDs and respect explicit owner IDs', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
  const page = render(
    <ThestralUIProvider config={config} disableInjectCSS>
      <Tabs defaultValue="billing">
        <Tabs.List>
          <Tabs.Tab asChild value="billing">
            <a id="invoice-link" href="#invoice">
              Billing
            </a>
          </Tabs.Tab>
          <Tabs.Tab asChild id="account-tab" value="account">
            <button type="button" id="fallback-tab">
              Account
            </button>
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Content asChild value="billing">
          <section id="invoice">Invoice</section>
        </Tabs.Content>
        <Tabs.Content asChild forceMount id="account-panel" value="account">
          <section id="fallback-panel">Settings</section>
        </Tabs.Content>
      </Tabs>
    </ThestralUIProvider>
  )
  const tab = page.getByText('Billing')
  const panel = page.getByText('Invoice')
  expect(tab.id).toBe('invoice-link')
  expect(panel.id).toBe('invoice')
  expect(tab.getAttribute('aria-controls')).toBe(panel.id)
  expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
  const account = page.getByText('Account')
  const settings = page.getByText('Settings')
  expect(account.id).toBe('account-tab')
  expect(settings.id).toBe('account-panel')
  expect(account.getAttribute('aria-controls')).toBe(settings.id)
  expect(settings.getAttribute('aria-labelledby')).toBe(account.id)
})
