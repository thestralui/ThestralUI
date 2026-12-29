import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { toast, Toast } from '@thestralui/ui/components/overlays/toast/index'
import { Tooltip } from '@thestralui/ui/components/overlays/tooltip/index'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const duration = 937

function mount(children: React.ReactNode) {
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>
  )
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function watchTimers() {
  const started = vi.spyOn(globalThis, 'setTimeout')
  const cancelled = vi.spyOn(globalThis, 'clearTimeout')
  return (delay?: number) => {
    const timers = started.mock.calls.flatMap(([, ms], index) =>
      delay === undefined || delay === ms
        ? [{ handle: started.mock.results[index].value, ms }]
        : []
    )
    expect(timers.length, 'timer was scheduled').toBeGreaterThan(0)
    for (const { handle, ms } of timers) {
      expect(
        cancelled.mock.calls.some(([cancelledHandle]) => cancelledHandle === handle),
        `timer with delay ${ms} survived unmount`
      ).toBe(true)
    }
  }
}

test.each(['Tooltip', 'Popover'] as const)(
  '%s cancels its pending hover intent',
  (name) => {
    const assertCancelled = watchTimers()
    const changed = vi.fn()
    const trigger = <button type="button">Details</button>
    const view = mount(
      name === 'Tooltip' ? (
        <Tooltip delay={duration} onOpenChange={changed}>
          <Tooltip.Trigger asChild>{trigger}</Tooltip.Trigger>
          <Tooltip.Content>Details</Tooltip.Content>
        </Tooltip>
      ) : (
        <Popover hoverable={{ delay: duration }} onOpenChange={changed}>
          <Popover.Trigger asChild>{trigger}</Popover.Trigger>
          <Popover.Content>Details</Popover.Content>
        </Popover>
      )
    )
    fireEvent.mouseEnter(view.getByRole('button'))
    view.unmount()
    assertCancelled(duration)
    act(() => {
      vi.advanceTimersByTime(duration)
    })
    expect(changed).not.toHaveBeenCalled()
  }
)

test('unmount releases the Dialog portal, scroll lock, and pointer and focus listeners', () => {
  const add = vi.spyOn(document, 'addEventListener')
  const remove = vi.spyOn(document, 'removeEventListener')
  const html = document.documentElement
  const overflow = html.style.overflow
  const view = mount(
    <Dialog open modal>
      <Dialog.Portal data-testid="overlay">
        <Dialog.Content>
          <Dialog.Title>Settings</Dialog.Title>
          <Dialog.Description>Account preferences</Dialog.Description>
          <button type="button">Save</button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  act(() => {
    vi.advanceTimersByTime(1)
  })
  const portal = view.getByTestId('overlay')
  expect(view.container.contains(portal)).toBe(false)
  expect(portal.contains(view.getByRole('dialog'))).toBe(true)
  expect(html.style.overflow).toBe('hidden')
  view.unmount()
  expect(portal.isConnected).toBe(false)
  expect(html.style.overflow).toBe(overflow)
  for (const event of ['pointerdown', 'focusin']) {
    const registrations = add.mock.calls.filter(([type]) => type === event)
    expect(registrations.length).toBeGreaterThan(0)
    for (const args of registrations) {
      expect(remove).toHaveBeenCalledWith(...args)
    }
  }
})

test('unmount disconnects every observer that measured a Tabs trigger', () => {
  const active = new Set<Set<Element>>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      elements = new Set<Element>()
      observe(element: Element) {
        this.elements.add(element)
        active.add(this.elements)
      }
      unobserve(element: Element) {
        this.elements.delete(element)
      }
      disconnect() {
        active.delete(this.elements)
      }
    }
  )
  const view = mount(
    <Tabs defaultValue="account">
      <Tabs.List>
        <Tabs.Tab value="account">Account</Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  expect([...active].some((elements) => elements.has(view.getByRole('tab')))).toBe(true)
  view.unmount()
  expect(active.size).toBe(0)
})

function mountToaster() {
  return mount(
    <Toast duration={duration} reducedMotion closeButton>
      <Toast.Viewport data-testid="notifications">
        <Toast.List />
      </Toast.Viewport>
    </Toast>
  )
}

test('cancels the toast duration and unregisters the viewport hotkey', () => {
  const assertCancelled = watchTimers()
  const add = vi.spyOn(document, 'addEventListener')
  const remove = vi.spyOn(document, 'removeEventListener')
  const onAutoClose = vi.fn()
  const view = mountToaster()
  act(() => {
    toast('Saved', { onAutoClose })
  })
  expect(view.getByRole('status').textContent).toContain('Saved')
  view.unmount()
  assertCancelled(duration)
  act(() => {
    vi.advanceTimersByTime(duration)
  })
  expect(onAutoClose).not.toHaveBeenCalled()
  const keydowns = add.mock.calls.filter(([type]) => type === 'keydown')
  expect(keydowns.length).toBeGreaterThan(0)
  for (const args of keydowns) expect(remove).toHaveBeenCalledWith(...args)
})

test('unmount cancels the removal of a toast which just expired', () => {
  const onAutoClose = vi.fn()
  const view = mountToaster()
  act(() => {
    toast('Saved', { onAutoClose })
  })
  const assertCancelled = watchTimers()
  act(() => {
    vi.advanceTimersByTime(duration)
  })
  expect(onAutoClose).toHaveBeenCalledOnce()
  view.unmount()
  assertCancelled()
})

test('unmount cancels pending toast stack expansion', () => {
  const view = mountToaster()
  act(() => {
    toast('First')
    toast('Second')
  })
  const assertCancelled = watchTimers()
  fireEvent.mouseEnter(view.getByTestId('notifications'))
  view.unmount()
  assertCancelled()
})

test('unmount cancels manual toast removal, cooldown, and deferred collapse', () => {
  const view = mountToaster()
  act(() => {
    toast('Saved')
  })
  const assertCancelled = watchTimers()
  fireEvent.keyDown(view.getByRole('status'), { key: 'Escape' })
  fireEvent.mouseLeave(view.getByTestId('notifications'))
  view.unmount()
  assertCancelled()
})

test.each(['expire', 'dismiss'])(
  'a mounted toast finishes its %s transition',
  (action) => {
    const view = mountToaster()
    act(() => {
      toast('Saved')
    })
    if (action === 'expire') {
      act(() => {
        vi.advanceTimersByTime(duration)
      })
    } else {
      fireEvent.keyDown(view.getByRole('status'), { key: 'Escape' })
    }
    expect(view.getByRole('status').textContent).toContain('Saved')
    act(() => {
      vi.advanceTimersByTime(duration)
    })
    expect(view.queryByRole('status')).toBeNull()
  }
)

test('dismissing the stack preserves a toast replaced during its exit', () => {
  const view = mountToaster()
  act(() => {
    toast('Uploading', { id: 'upload' })
    toast('Queued', { id: 'queue' })
  })
  expect(view.getAllByRole('status')).toHaveLength(2)

  act(() => {
    toast.dismiss()
  })
  expect(view.baseElement.querySelectorAll('[data-removed="true"]')).toHaveLength(2)
  act(() => {
    vi.advanceTimersByTime(100)
  })
  act(() => {
    toast('Uploaded', { id: 'upload' })
  })
  act(() => {
    vi.advanceTimersByTime(400)
  })

  expect(view.getByRole('status').textContent).toContain('Uploaded')
  expect(view.queryByText('Queued')).toBeNull()
})

test('dismissing the stack unmounts settled and entering cards after one fade', async () => {
  const view = mount(
    <Toast>
      <Toast.Viewport>
        <Toast.List />
      </Toast.Viewport>
    </Toast>
  )
  act(() => {
    toast('Settled')
  })
  act(() => {
    vi.advanceTimersByTime(400)
  })
  act(() => {
    toast('Entering')
  })
  act(() => {
    vi.advanceTimersByTime(16)
  })
  const cards = view.getAllByRole('status')
  expect(cards).toHaveLength(2)
  for (const card of cards) {
    // JSDOM has no CSS animation API. A finished fade has no running animations.
    const frame = card.closest<HTMLElement>('[data-removed]')!
    frame.getAnimations = () => []
  }

  act(() => {
    toast.dismiss()
  })
  const fading = view.baseElement.querySelectorAll<HTMLElement>('[data-removed="true"]')
  expect(fading).toHaveLength(2)
  for (const frame of fading) {
    expect(frame.style.transition).toMatch(/\bopacity (?:200ms|0\.2s)\b/)
    expect(getComputedStyle(frame).opacity).toBe('0')
  }
  act(() => {
    vi.advanceTimersByTime(199)
  })
  expect(view.getAllByRole('status')).toEqual(cards)
  await act(async () => {
    vi.advanceTimersByTime(1)
  })
  expect(view.queryAllByRole('status')).toHaveLength(0)
})

test('cleanup contract rejects a fixture that leaves its timer running', () => {
  function TimerFixture({ release }: { release: boolean }) {
    React.useEffect(() => {
      const timer = setTimeout(() => {}, duration)
      return () => {
        if (release) clearTimeout(timer)
      }
    }, [release])
    return null
  }
  const assertCancelled = watchTimers()
  mount(<TimerFixture release />).unmount()
  assertCancelled(duration)
  mount(<TimerFixture release={false} />).unmount()
  expect(() => assertCancelled(duration)).toThrow(
    `timer with delay ${duration} survived unmount`
  )
})
