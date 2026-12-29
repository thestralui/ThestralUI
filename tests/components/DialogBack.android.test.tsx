import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const listeners = vi.hoisted(() => new Set<() => boolean>())
vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    Platform: { ...rn.Platform, OS: 'android' },
    BackHandler: {
      addEventListener(event: string, callback: () => boolean) {
        expect(event).toBe('hardwareBackPress')
        listeners.add(callback)
        return { remove: () => listeners.delete(callback) }
      },
    },
  }
})

test('Android Back consumes the most recently opened modal before the route', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const outer = vi.fn(),
    inner = vi.fn(),
    route = vi.fn(() => true)
  listeners.add(route)
  const back = () => [...listeners].reverse().some((listener) => listener())
  const scene = (first: boolean, second: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Dialog open={first} onOpenChange={outer}>
        <Dialog.Content>
          <Dialog.Title>Places</Dialog.Title>
        </Dialog.Content>
      </Dialog>
      <Dialog open={second} onOpenChange={inner}>
        <Dialog.Content>
          <Dialog.Title>Save to list</Dialog.Title>
        </Dialog.Content>
      </Dialog>
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(scene(true, false))
    })
    await act(async () => tree.update(scene(true, true)))
    await act(async () => {
      expect(back()).toBe(true)
    })
    expect(inner).toHaveBeenCalledExactlyOnceWith(false)
    expect(outer).not.toHaveBeenCalled()
    expect(route).not.toHaveBeenCalled()
    await act(async () => tree.update(scene(true, false)))
    await act(async () => {
      expect(back()).toBe(true)
    })
    expect(outer).toHaveBeenCalledExactlyOnceWith(false)
    expect(route).not.toHaveBeenCalled()
    await act(async () => tree.update(scene(false, false)))
    expect(back()).toBe(true)
    expect(route).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree?.unmount())
    listeners.delete(route)
    expect(listeners.size).toBe(0)
  }
})
