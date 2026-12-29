import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const listeners = vi.hoisted(() => new Set<() => boolean>())
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android' },
  BackHandler: {
    addEventListener(type: string, handle: () => boolean) {
      expect(type).toBe('hardwareBackPress')
      listeners.add(handle)
      return { remove: () => listeners.delete(handle) }
    },
  },
}))

test('only an open inline menu can consume Android Back before its underlying route', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const close = vi.fn()
  const route = vi.fn(() => true)
  const back = () => [...listeners].reverse().some((listener) => listener())
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Menu native={false} open={open} onOpenChange={close}>
        <Menu.Trigger>
          <View />
        </Menu.Trigger>
        <Menu.Content forceMount>
          <Menu.Item key="share" textValue="Share">
            Share
          </Menu.Item>
        </Menu.Content>
      </Menu>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  listeners.add(route)
  try {
    await act(async () => {
      tree = create(scene(true))
    })
    await act(async () => {
      expect(back()).toBe(true)
    })
    expect(close).toHaveBeenCalledExactlyOnceWith(false)
    expect(route).not.toHaveBeenCalled()
    await act(async () => tree.update(scene(false)))
    await act(async () => {
      expect(back()).toBe(true)
    })
    expect(route).toHaveBeenCalledOnce()
    expect(close).toHaveBeenCalledTimes(1)
  } finally {
    await act(async () => tree?.unmount())
    listeners.delete(route)
    expect(listeners.size).toBe(0)
  }
})
