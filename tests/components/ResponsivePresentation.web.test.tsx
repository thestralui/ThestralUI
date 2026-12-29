import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('a web popover opens from a 160 px card without exceeding the compact viewport', async () => {
  vi.stubGlobal('visualViewport', undefined)
  vi.stubGlobal('innerWidth', 160)
  const app = render(
    <ThestralUIProvider config={config}>
      <div style={{ width: 160 }}>
        <Popover native="web" defaultOpen>
          <Popover.Trigger>Options</Popover.Trigger>
          <Popover.Content aria-label="Options">
            <button type="button">Edit</button>
          </Popover.Content>
        </Popover>
      </div>
    </ThestralUIProvider>
  )
  const panel = await app.findByRole('dialog', { name: 'Options' })
  await waitFor(() => expect(panel.style.width).toBe('160px'))
  expect(panel.style.left).toBe('0px')
})

test('an external anchor opens an adaptive modal, locks the page and receives focus after Escape', async () => {
  function Menu() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button
          type="button"
          data-testid="external-trigger"
          onClick={() => setOpen(true)}
        >
          Save
        </button>
        <Popover native anchorID="external-trigger" open={open} onOpenChange={setOpen}>
          <Popover.Content aria-label="Save venue">
            <button type="button">Favourites</button>
          </Popover.Content>
        </Popover>
      </>
    )
  }
  vi.stubGlobal('visualViewport', undefined)
  vi.stubGlobal('innerWidth', 1440)
  vi.stubGlobal('innerHeight', 900)
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="dark">
      <Menu />
    </ThestralUIProvider>
  )
  const anchor = view.getByRole('button', { name: 'Save' })
  vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(700, 120, 100, 40)
  )
  fireEvent.click(anchor)
  const dialog = await view.findByRole('dialog', { name: 'Save venue' })
  await waitFor(() => expect(dialog.style.left).toBe('440px'))
  expect(dialog.style.top).toBe('168px')
  const arrow = () => document.querySelector<HTMLElement>('[data-popover-arrow]')
  await waitFor(() => expect(arrow()?.dataset.popoverArrow).toBe('top'))
  expect(getComputedStyle(arrow()!).left).toBe('744px')
  expect(getComputedStyle(arrow()!).top).toBe('162px')
  vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(700, 860, 100, 40)
  )
  act(() => window.dispatchEvent(new Event('resize')))
  await waitFor(() => expect(arrow()?.dataset.popoverArrow).toBe('bottom'))
  expect(getComputedStyle(arrow()!).top).toBe('846px')
  expect(document.documentElement.style.overflow).toBe('hidden')
  await waitFor(() =>
    expect(view.getByRole('button', { name: 'Favourites' })).toHaveFocus()
  )
  vi.stubGlobal('innerWidth', 393)
  act(() => window.dispatchEvent(new Event('resize')))
  expect(dialog.style.width).toBe('393px')
  expect(dialog.style.bottom).toBe('0px')
  expect(arrow()).toBeNull()
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  await waitFor(() => expect(view.queryByRole('dialog')).toBeNull())
  await waitFor(() => expect(anchor).toHaveFocus())
  expect(document.documentElement.style.overflow).not.toBe('hidden')
})

test('Escape dismisses a confirmation before its requesting modal sheet', async () => {
  function Checkout() {
    const [sheet, setSheet] = useState(true)
    const [alert, setAlert] = useState(false)
    return (
      <>
        <Sheet modal open={sheet} onOpenChange={setSheet} aria-label="Checkout">
          <Sheet.Container>
            <button type="button" onClick={() => setAlert(true)}>
              Pay
            </button>
          </Sheet.Container>
        </Sheet>
        <Dialog open={alert} onOpenChange={setAlert}>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content aria-label="Authorize">
              <button type="button">Cancel</button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </>
    )
  }
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="dark">
      <Checkout />
    </ThestralUIProvider>
  )
  fireEvent.click(await view.findByRole('button', { name: 'Pay' }))
  await view.findByRole('dialog', { name: 'Authorize' })
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  await waitFor(() =>
    expect(view.queryByRole('dialog', { name: 'Authorize' })).toBeNull()
  )
  expect(view.getByRole('dialog', { name: 'Checkout' })).toBeVisible()
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  await waitFor(() => expect(view.queryByRole('dialog', { name: 'Checkout' })).toBeNull())
})
