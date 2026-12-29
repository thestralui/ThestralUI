import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { FocusScope } from '@thestralui/focus-scope'
import { Portal } from '@thestralui/portal'
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { Button, Dialog, Sheet } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

function Fixture({ removeOpener = false }) {
  const [open, setOpen] = useState(false)
  const [first, setFirst] = useState(true)
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <button type="button">Previous</button>
      <Dialog open={open} onOpenChange={setOpen}>
        {first && (
          <Dialog.Trigger asChild>
            <Button>First opener</Button>
          </Dialog.Trigger>
        )}
        {!removeOpener && (
          <Dialog.Trigger asChild>
            <Button>Second opener</Button>
          </Dialog.Trigger>
        )}
        <Dialog.Portal>
          <Dialog.Content>
            <Dialog.Title>Settings</Dialog.Title>
            <Dialog.Description>Project preferences</Dialog.Description>
            <Button
              onPress={() => {
                if (removeOpener) setFirst(false)
                setOpen(false)
              }}
            >
              Close
            </Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </ThestralUIProvider>
  )
}

test('unmount during idle restores focus before the document is torn down', async () => {
  vi.useFakeTimers()
  try {
    const opener = render(<button type="button">Open</button>).getByRole('button')
    opener.focus()
    const onUnmountAutoFocus = vi.fn()
    const scope = render(
      <FocusScope onUnmountAutoFocus={onUnmountAutoFocus}>
        <button type="button">Inside</button>
      </FocusScope>
    )
    expect(opener).toHaveFocus()
    scope.getByRole('button', { name: 'Inside' }).focus()
    scope.unmount()
    const focusAfterUnmount = document.activeElement

    vi.stubGlobal('document', undefined)
    await vi.runAllTimersAsync()
    expect(focusAfterUnmount).toBe(opener)
    expect(onUnmountAutoFocus).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  }
})

test('restores focus to each pointer opener even when another trigger mounted last', async () => {
  const view = render(<Fixture />)
  for (const name of ['First opener', 'Second opener']) {
    const opener = view.getByRole('button', { name })
    view.getByRole('button', { name: 'Previous' }).focus()
    fireEvent.click(opener)
    const close = await view.findByRole('button', { name: 'Close' })
    await waitFor(() => expect(close).toHaveFocus())
    fireEvent.click(close)
    await waitFor(() => expect(opener).toHaveFocus())
  }
})

test('returns to the prior focus when a modal removes its opener while closing', async () => {
  const view = render(<Fixture removeOpener />)
  const previous = view.getByRole('button', { name: 'Previous' })
  previous.focus()
  fireEvent.click(view.getByRole('button', { name: 'First opener' }))
  const close = await view.findByRole('button', { name: 'Close' })
  await waitFor(() => expect(close).toHaveFocus())
  fireEvent.click(close)
  expect(view.queryByRole('button', { name: 'First opener' })).toBeNull()
  await waitFor(() => expect(previous).toHaveFocus())
})

test('simultaneous sibling dismissal respects focus ownership in both opening orders', async () => {
  function Siblings() {
    const [open, setOpen] = useState<string[]>([])
    return (
      <ThestralUIProvider config={config} defaultTheme="light">
        {['First', 'Second'].map((name) => (
          <Dialog
            key={name}
            modal={false}
            open={open.includes(name)}
            onOpenChange={(next) =>
              setOpen((previous) =>
                next ? [...previous, name] : previous.filter((entry) => entry !== name)
              )
            }
          >
            <Dialog.Trigger asChild>
              <Button>{name} opener</Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Content onInteractOutside={(event) => event.cancel()}>
                <Dialog.Title>{name}</Dialog.Title>
                <Dialog.Description>{name} settings</Dialog.Description>
                <Button onPress={() => setOpen([])}>Close both</Button>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>
        ))}
      </ThestralUIProvider>
    )
  }
  const view = render(<Siblings />)
  for (const [older, newer] of [
    ['First', 'Second'],
    ['Second', 'First'],
  ]) {
    fireEvent.click(view.getByRole('button', { name: older + ' opener' }))
    const first = await view.findByRole('dialog', { name: older })
    await waitFor(() => expect(within(first).getByRole('button')).toHaveFocus())
    const opener = view.getByRole('button', { name: newer + ' opener' })
    fireEvent.click(opener)
    const second = await view.findByRole('dialog', { name: newer })
    const close = within(second).getByRole('button')
    await waitFor(() => expect(close).toHaveFocus())
    fireEvent.click(close)
    await waitFor(() => expect(opener).toHaveFocus())
  }
})

test('a trapped focus scope wraps Option+Tab like Tab, as Safari users move with it', () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <FocusScope trapped loop>
        <div>
          <button type="button">First</button>
          <button type="button">Last</button>
        </div>
      </FocusScope>
    </ThestralUIProvider>
  )
  const first = view.getByRole('button', { name: 'First' })
  const last = view.getByRole('button', { name: 'Last' })
  last.focus()
  fireEvent.keyDown(last, { key: 'Tab', altKey: true })
  expect(first).toHaveFocus()
  fireEvent.keyDown(first, { key: 'Tab', altKey: true, shiftKey: true })
  expect(last).toHaveFocus()
})

test('a modal sheet owns the next keystroke as soon as it opens', async () => {
  function Hours() {
    const [open, setOpen] = useState(false)
    return (
      <ThestralUIProvider config={config} defaultTheme="light">
        <button type="button" onClick={() => setOpen(true)}>
          Hours
        </button>
        {open && (
          <Sheet modal open onOpenChange={setOpen} snapPointsMode="fit">
            <Sheet.Container>
              <button type="button" onClick={() => setOpen(false)}>
                Close
              </button>
            </Sheet.Container>
          </Sheet>
        )}
      </ThestralUIProvider>
    )
  }
  const view = render(<Hours />)
  const trigger = view.getByRole('button', { name: 'Hours' })
  trigger.focus()
  fireEvent.click(trigger)
  const close = view.getByRole('button', { name: 'Close' })
  expect(close).toHaveFocus()
  expect(fireEvent.keyDown(close, { key: 'Tab' })).toBe(false)
  fireEvent.keyDown(close, { key: 'Escape' })
  await waitFor(() => expect(trigger).toHaveFocus())
  expect(close).not.toBeInTheDocument()
})

test.each(['Sheet', 'Dialog'])(
  '%s recovers focus when the active action is replaced and dismisses on Escape',
  async (kind) => {
    function Steps() {
      const [open, setOpen] = useState(true)
      const [confirmed, setConfirmed] = useState(false)
      const actions = (
        <>
          <Button onPress={() => setOpen(false)}>Close</Button>
          {confirmed ? (
            <span>Receipt</span>
          ) : (
            <Button onPress={() => setConfirmed(true)}>Pay</Button>
          )}
        </>
      )
      return (
        <ThestralUIProvider config={config} defaultTheme="light">
          {kind === 'Sheet' ? (
            <Sheet modal open={open} onOpenChange={setOpen} snapPointsMode="fit">
              <Sheet.Overlay />
              <Sheet.Container>
                <Sheet.Handle />
                {actions}
              </Sheet.Container>
            </Sheet>
          ) : (
            <Dialog modal open={open} onOpenChange={setOpen}>
              <Dialog.Portal>
                <Dialog.Content>
                  <Dialog.Title>Bill</Dialog.Title>
                  <Dialog.Description>Payment options</Dialog.Description>
                  {actions}
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog>
          )}
          <output>{open ? 'Open' : 'Dismissed'}</output>
        </ThestralUIProvider>
      )
    }
    const view = render(<Steps />)
    const pay = await view.findByRole('button', { name: 'Pay' })
    const close = view.getByRole('button', { name: 'Close' })
    await waitFor(() => expect(close).toHaveFocus())
    act(() => pay.focus())
    fireEvent.click(pay)
    expect(view.queryByRole('button', { name: 'Pay' })).toBeNull()
    await waitFor(() => expect(close).toHaveFocus())
    expect(fireEvent.keyDown(close, { key: 'Tab' })).toBe(false)
    expect(close).toHaveFocus()
    fireEvent.keyDown(close, { key: 'Escape' })
    await view.findByText('Dismissed')
  }
)

test('a trapped dialog keeps keyboard focus when its final control disappears', async () => {
  const steps = (pending: boolean) => (
    <FocusScope trapped loop focusOnIdle={false}>
      <div role="dialog">
        {pending ? <button type="button">Confirm</button> : <p>Receipt</p>}
      </div>
    </FocusScope>
  )
  const view = render(steps(true))
  await waitFor(() => expect(view.getByRole('button')).toHaveFocus())
  view.rerender(steps(false))
  const dialog = view.getByRole('dialog')
  await waitFor(() => expect(dialog).toHaveFocus())
  expect(fireEvent.keyDown(dialog, { key: 'Tab' })).toBe(false)
})

test('open sheets and dialogs isolate document siblings while preserving their nested portals', async () => {
  const scene = (inner: boolean, sibling: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <button type="button" data-testid="page">
        Venue
      </button>
      <Sheet modal open>
        <Sheet.Container>
          <button type="button" data-testid="outer">
            Area
          </button>
          <Portal open>
            <button type="button" data-testid="list">
              Choices
            </button>
          </Portal>
          {inner && (
            <Dialog open>
              <Dialog.Portal>
                <Dialog.Content>
                  <Dialog.Title>Details</Dialog.Title>
                  <Dialog.Description>Selection details</Dialog.Description>
                  <button type="button" data-testid="inner">
                    Confirm
                  </button>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog>
          )}
        </Sheet.Container>
      </Sheet>
      {sibling && (
        <Dialog open>
          <Dialog.Portal zIndex={200000}>
            <Dialog.Content>
              <Dialog.Title>Wallet</Dialog.Title>
              <Dialog.Description>Wallet details</Dialog.Description>
              <button type="button" data-testid="sibling">
                Close wallet
              </button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      )}
    </ThestralUIProvider>
  )
  const preserved = document.createElement('aside')
  preserved.setAttribute('inert', '')
  document.body.append(preserved)
  const external = document.createElement('nav')
  const view = render(scene(false, false))
  const isolated = (testID: string) => !!view.getByTestId(testID).closest('[inert]')
  try {
    expect([isolated('page'), isolated('outer'), isolated('list')]).toEqual([
      true,
      false,
      false,
    ])
    document.body.append(external)
    await waitFor(() => expect(external.hasAttribute('inert')).toBe(true))
    view.rerender(scene(true, false))
    expect([isolated('outer'), isolated('list'), isolated('inner')]).toEqual([
      true,
      true,
      false,
    ])
    view.rerender(scene(false, true))
    expect([isolated('page'), isolated('outer'), isolated('sibling')]).toEqual([
      true,
      true,
      false,
    ])
    view.rerender(scene(false, false))
    expect([isolated('page'), isolated('outer'), isolated('list')]).toEqual([
      true,
      false,
      false,
    ])
    view.unmount()
    expect(external.hasAttribute('inert')).toBe(false)
    expect(preserved.hasAttribute('inert')).toBe(true)
  } finally {
    external.remove()
    preserved.remove()
  }
})
