import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities } from 'thestralui/styling'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { StrictMode, useState } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('a keyed replacement waits for the old native window to finish dismissing', async () => {
  const { platform, modules } = getNativeCapabilities()
  const android = platform === 'android'
  const host = android ? modules.ThestralMaterial : modules.ThestralPresentation
  const method = android ? 'dialog' : 'alert'
  const before = { [method]: host[method], dismissAlert: host.dismissAlert }
  let finish: ((result: { action: string | null }) => void) | undefined
  const present = vi.fn((_request: { id: string; title: string }) => {
    if (finish) return Promise.reject(new Error('Another presentation is active'))
    return new Promise<{ action: string | null }>((resolve) => {
      finish = (result) => {
        finish = undefined
        resolve(result)
      }
    })
  })
  const dismissAlert = vi.fn().mockResolvedValue(undefined)
  const clicked = vi.fn()
  const changed = vi.fn()
  const scene = (name: string) => (
    <StrictMode>
      <ThestralUIProvider config={config}>
        <AlertDialog key={name} native open onOpenChange={changed}>
          <AlertDialog.Title>{name}</AlertDialog.Title>
          <AlertDialog.Action onPress={() => clicked(name)}>Confirm</AlertDialog.Action>
        </AlertDialog>
      </ThestralUIProvider>
    </StrictMode>
  )
  let tree: ReactTestRenderer | undefined
  try {
    Object.assign(host, { [method]: present, dismissAlert })
    await act(async () => {
      tree = create(scene('First'))
    })
    expect(present).toHaveBeenCalledOnce()
    expect(dismissAlert).not.toHaveBeenCalled()
    const first = present.mock.calls[0][0]
    await act(async () => tree?.update(scene('Next')))
    expect(dismissAlert).toHaveBeenCalledExactlyOnceWith(first.id)
    expect(present).toHaveBeenCalledOnce()
    await act(async () => finish?.({ action: '0' }))
    expect(clicked).not.toHaveBeenCalled()
    expect(changed).not.toHaveBeenCalled()
    expect(present).toHaveBeenCalledTimes(2)
    expect(present.mock.calls[1][0].title).toBe('Next')
    expect(present.mock.calls[1][0].id).not.toBe(first.id)
    await act(async () => finish?.({ action: '0' }))
    expect(clicked).toHaveBeenCalledExactlyOnceWith('Next')
    expect(changed).toHaveBeenCalledExactlyOnceWith(false)
  } finally {
    await act(async () => tree?.unmount())
    await act(async () => finish?.({ action: null }))
    Object.assign(host, before)
  }
})

test('close, immediate reopen and unmount dismiss only the owned native request', async () => {
  const { platform, modules } = getNativeCapabilities()
  const android = platform === 'android'
  const host = android ? modules.ThestralMaterial : modules.ThestralPresentation
  const method = android ? 'dialog' : 'alert'
  const before = { [method]: host[method], dismissAlert: host.dismissAlert }
  const finish: ((result: { action: string | null }) => void)[] = []
  const present = vi.fn(
    () =>
      new Promise((resolve) => {
        finish.push(resolve)
      })
  )
  const dismissAlert = vi.fn().mockResolvedValue(undefined)
  const clicked = vi.fn()
  const changed = vi.fn()
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <AlertDialog native open={open} onOpenChange={changed}>
        <AlertDialog.Title>Remove?</AlertDialog.Title>
        <AlertDialog.Action onPress={clicked}>Remove</AlertDialog.Action>
      </AlertDialog>
    </ThestralUIProvider>
  )
  let tree: ReactTestRenderer | undefined
  try {
    Object.assign(host, { [method]: present, dismissAlert })
    await act(async () => {
      tree = create(scene(true))
    })
    const request = (i: number) => vi.mocked(host[method]).mock.calls[i][0]
    const first = request(0)
    expect(first.id).toEqual(expect.any(String))
    await act(async () => tree?.update(scene(false)))
    expect(dismissAlert).toHaveBeenCalledExactlyOnceWith(first.id)
    await act(async () => tree?.update(scene(true)))
    await act(async () => finish[0]({ action: '0' }))
    expect(present).toHaveBeenCalledTimes(2)
    const next = request(1)
    expect(next.id).not.toBe(first.id)
    await act(async () => tree?.unmount())
    expect(dismissAlert.mock.calls).toEqual([[first.id], [next.id]])
    await act(async () => finish[1]({ action: '0' }))
    expect(clicked).not.toHaveBeenCalled()
    expect(changed).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree?.unmount())
    Object.assign(host, before)
  }
})

test('a visible alert dispatches the latest handler and refreshes changed labels safely', async () => {
  const { platform, modules } = getNativeCapabilities()
  const android = platform === 'android'
  const host = android ? modules.ThestralMaterial : modules.ThestralPresentation
  const method = android ? 'dialog' : 'alert'
  const before = { [method]: host[method], dismissAlert: host.dismissAlert }
  const finish: ((value: { action: string }) => void)[] = []
  const present = vi.fn(
    (_request: { title: string }) =>
      new Promise<{ action: string }>((resolve) => {
        finish.push(resolve)
      })
  )
  const dismissAlert = vi.fn()
  const click = vi.fn()
  const scene = (title: string, value: number) => (
    <ThestralUIProvider config={config}>
      <AlertDialog native open>
        <AlertDialog.Title>{title}</AlertDialog.Title>
        <AlertDialog.Action onPress={() => click(value)}>Confirm</AlertDialog.Action>
      </AlertDialog>
    </ThestralUIProvider>
  )
  let tree: ReactTestRenderer | undefined
  try {
    Object.assign(host, { [method]: present, dismissAlert })
    await act(async () => {
      tree = create(scene('Delete?', 1))
    })
    await act(async () => tree?.update(scene('Archive?', 2)))
    expect(dismissAlert).toHaveBeenCalledOnce()
    await act(async () => finish[0]({ action: '0' }))
    expect(click).not.toHaveBeenCalled()
    expect(present.mock.calls[1][0].title).toBe('Archive?')
    await act(async () => tree?.update(scene('Archive?', 3)))
    expect(present).toHaveBeenCalledTimes(2)
    await act(async () => finish[1]({ action: '0' }))
    expect(click).toHaveBeenCalledExactlyOnceWith(3)
  } finally {
    await act(async () => tree?.unmount())
    await act(async () => finish.at(-1)?.({ action: '0' }))
    Object.assign(host, before)
  }
})

export function controlledAlertCases() {
  test('a controlled alert returns after a declined action or dismissal until its owner closes it', async () => {
    const { platform, modules } = getNativeCapabilities()
    const android = platform === 'android'
    const host = android ? modules.ThestralMaterial : modules.ThestralPresentation
    const method = android ? 'dialog' : 'alert'
    const before = { [method]: host[method], dismissAlert: host.dismissAlert }
    const finish: ((result: { action: string | null }) => void)[] = []
    const present = vi.fn(
      (_request: { id: string }) =>
        new Promise<{ action: string | null }>((resolve) => {
          finish.push(resolve)
        })
    )
    const clicked = vi.fn()
    const changed = vi.fn()
    let accept = false
    function Owner() {
      const [open, setOpen] = useState(true)
      return (
        <AlertDialog
          native
          open={open}
          onOpenChange={(next) => {
            changed(next)
            if (accept) setOpen(next)
          }}
        >
          <AlertDialog.Title>Save changes?</AlertDialog.Title>
          <AlertDialog.Action onPress={clicked}>Save</AlertDialog.Action>
        </AlertDialog>
      )
    }
    let tree: ReactTestRenderer | undefined
    try {
      Object.assign(host, { [method]: present, dismissAlert: vi.fn() })
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <Owner />
          </ThestralUIProvider>
        )
      })
      await act(async () => finish[0]({ action: '0' }))
      expect(clicked).toHaveBeenCalledOnce()
      expect(changed).toHaveBeenCalledExactlyOnceWith(false)
      expect(present).toHaveBeenCalledTimes(2)
      expect(present.mock.calls[1][0].id).not.toBe(present.mock.calls[0][0].id)
      await act(async () => finish[1]({ action: null }))
      expect(clicked).toHaveBeenCalledOnce()
      expect(present).toHaveBeenCalledTimes(3)
      accept = true
      await act(async () => finish[2]({ action: '0' }))
      expect(clicked).toHaveBeenCalledTimes(2)
      expect(changed.mock.calls).toEqual([[false], [false], [false]])
      expect(present).toHaveBeenCalledTimes(3)
    } finally {
      await act(async () => tree?.unmount())
      await act(async () => finish.at(-1)?.({ action: null }))
      Object.assign(host, before)
    }
  })

  test('a failed native presentation requests close without retrying a retained open prop', async () => {
    const { platform, modules } = getNativeCapabilities()
    const android = platform === 'android'
    const host = android ? modules.ThestralMaterial : modules.ThestralPresentation
    const method = android ? 'dialog' : 'alert'
    const before = host[method]
    const present = vi.fn().mockRejectedValueOnce(new Error('Window unavailable'))
    const changed = vi.fn()
    let tree: ReactTestRenderer | undefined
    try {
      host[method] = present
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <AlertDialog native open onOpenChange={changed}>
              <AlertDialog.Title>Save changes?</AlertDialog.Title>
            </AlertDialog>
          </ThestralUIProvider>
        )
      })
      expect(changed).toHaveBeenCalledExactlyOnceWith(false)
      expect(present).toHaveBeenCalledOnce()
    } finally {
      await act(async () => tree?.unmount())
      host[method] = before
    }
  })
}
