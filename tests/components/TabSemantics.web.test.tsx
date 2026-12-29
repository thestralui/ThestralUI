import { cleanup, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
})

test('server HTML connects the selected tab and panel before registration', () => {
  const html = renderToString(
    <ThestralUIProvider config={config} disableInjectCSS>
      <Tabs defaultValue="my account">
        <Tabs.List>
          <Tabs.Tab value="my account">Account</Tabs.Tab>
          <Tabs.Tab value="payments">Payments</Tabs.Tab>
          <Tabs.Tab value="invoices" id="invoice-tab">
            Invoices
          </Tabs.Tab>
          <Tabs.Tab value="receipts" asChild>
            <button type="button" id="receipt-tab">
              Receipts
            </button>
          </Tabs.Tab>
        </Tabs.List>
        <>
          <Tabs.List>
            <Tabs.Tab value="my account">Mirror</Tabs.Tab>
          </Tabs.List>
          <Tabs.Content value="my account">Profile</Tabs.Content>
          <Tabs.Content value="payments">Cards</Tabs.Content>
          <Tabs.Content forceMount value="invoices" id="invoice-panel">
            Bills
          </Tabs.Content>
          <Tabs.Content forceMount value="receipts" asChild>
            <section id="receipt-panel">Receipts</section>
          </Tabs.Content>
        </>
      </Tabs>
    </ThestralUIProvider>
  )
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const [tab, inactive, invoice, receipt, mirror] = doc.querySelectorAll('[role="tab"]')
  const panel = doc.querySelector('[role="tabpanel"]')!
  expect(tab.id).toMatch(/^\S+$/)
  expect(panel.id).toMatch(/^\S+$/)
  expect(tab.getAttribute('aria-controls')).toBe(panel.id)
  expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
  expect(inactive.hasAttribute('aria-controls')).toBe(false)
  expect(mirror.id).toBeTruthy()
  expect(mirror.id).not.toBe(tab.id)
  expect(mirror.getAttribute('aria-controls')).toBe(panel.id)
  for (const [trigger, name] of [
    [invoice, 'invoice'],
    [receipt, 'receipt'],
  ] as const) {
    expect(trigger.id).toBe(`${name}-tab`)
    expect(trigger.getAttribute('aria-controls')).toBe(`${name}-panel`)
    expect(doc.getElementById(`${name}-panel`)?.getAttribute('aria-labelledby')).toBe(
      trigger.id
    )
  }
})

test('a stable tab ref stays attached when the title changes', () => {
  const ref = vi.fn()
  const scene = (title: string) => (
    <ThestralUIProvider config={config} disableInjectCSS>
      <Tabs defaultValue="account">
        <Tabs.List>
          <Tabs.Tab value="account" ref={ref}>
            {title}
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>
  )
  const page = render(scene('Account'))
  const tab = page.getByRole('tab')
  page.rerender(scene('Profile'))
  expect(ref).toHaveBeenCalledExactlyOnceWith(tab)
  page.unmount()
  expect(ref).toHaveBeenLastCalledWith(null)
})

test('the list announces its own orientation and hides inactive force-mounted panels', () => {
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
