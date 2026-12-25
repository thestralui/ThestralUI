import { AlertDialog } from '@thestralui/alert-dialog'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { getNativeCapabilities } from '@thestralui/constants'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { StrictMode } from 'react'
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
