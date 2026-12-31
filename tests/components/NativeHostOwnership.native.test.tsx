import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { useNativeControlLabel } from '@thestralui/ui/behaviors/accessibility/nativeControlLabels'
import { useNativeHost } from '@thestralui/ui/runtime/ports/control-labels'
import { getRuntime } from '@thestralui/ui/runtime/runtime'
import { act, render } from '@testing-library/react-native'
import { useLayoutEffect } from 'react'
import { Label } from 'thestralui'
import {
  createThestralUI,
  getNativeCapabilities,
  Text,
  ThestralUIProvider,
} from 'thestralui/styling'
import { focusFocusable, useFocusable } from 'thestralui/unstyled'
import { Image } from '@thestralui/ui/components/media/image/index'
import { expect, test, vi } from 'vitest'

const setup = () => createThestralUI(getDefaultThestralUIConfig('native'))

function downloads() {
  const bridge = getNativeCapabilities().modules.ThestralBehaviours
  const pending = new Map<number, (ok: boolean) => void>()
  const abortImagePrefetch = vi.fn((id: number) => pending.get(id)?.(false))
  Object.assign(bridge, {
    prefetchImage: (_url: string, id: number) =>
      new Promise<boolean>((done) => {
        pending.set(id, done)
      }),
    abortImagePrefetch,
  })
  return {
    pending,
    abortImagePrefetch,
    restore() {
      delete bridge.prefetchImage
      delete bridge.abortImagePrefetch
    },
  }
}

test('two native roots isolate matching field IDs, labels and simultaneous bridge requests', async () => {
  const config = setup()
  const loader = downloads()
  const ids: number[] = []
  const results: Promise<boolean>[] = []
  function Editor({ focus, uri }: { focus: () => void; uri: string }) {
    const { ref } = useFocusable({ props: { id: 'account' } })
    const caption = useNativeControlLabel('account')
    const { images } = useNativeHost()
    useLayoutEffect(() => {
      ref({ focus })
      return () => {
        ref(null)
      }
    }, [focus, ref])
    useLayoutEffect(() => {
      results.push(images.prefetch(uri, (id) => ids.push(id)))
    }, [images, uri])
    return <Text testID="caption">{caption}</Text>
  }
  function mount(name: string) {
    const focus = vi.fn()
    const page = render(
      <ThestralUIProvider config={config}>
        <Label testID="label" htmlFor="account">
          {name}
        </Label>
        <ThestralUIProvider config={config}>
          <Editor focus={focus} uri={'https://example.org/' + name} />
        </ThestralUIProvider>
      </ThestralUIProvider>
    )
    return {
      focus,
      page,
      press() {
        const { props } = page.getByTestId('label')
        act(() => {
          props.onResponderGrant(pressEvent())
          props.onResponderRelease(pressEvent())
        })
      },
    }
  }
  try {
    const first = mount('Primary')
    setup()
    const second = mount('Secondary')
    expect(first.page.getByTestId('caption').props.children).toBe('Primary')
    expect(second.page.getByTestId('caption').props.children).toBe('Secondary')
    expect(ids).toHaveLength(2)
    expect(ids[0]).not.toBe(ids[1])
    expect([...loader.pending.keys()]).toEqual(ids)
    focusFocusable('account')
    expect(first.focus).not.toHaveBeenCalled()
    expect(second.focus).not.toHaveBeenCalled()
    first.press()
    expect(first.focus).toHaveBeenCalledOnce()
    expect(second.focus).not.toHaveBeenCalled()
    second.press()
    expect(second.focus).toHaveBeenCalledOnce()
    first.page.unmount()
    expect(loader.abortImagePrefetch).toHaveBeenCalledExactlyOnceWith(ids[0])
    expect(second.page.getByTestId('caption').props.children).toBe('Secondary')
    focusFocusable('account')
    expect(second.focus).toHaveBeenCalledTimes(2)
    loader.pending.get(ids[1])!(true)
    await expect(Promise.all(results)).resolves.toEqual([false, true])
    second.page.unmount()
    expect(loader.abortImagePrefetch).toHaveBeenCalledTimes(1)
    focusFocusable('account')
    expect(second.focus).toHaveBeenCalledTimes(2)
  } finally {
    loader.restore()
  }
})

test('runtime disposal cancels pending static images once and keeps IDs unique on a live bridge', async () => {
  setup()
  const loader = downloads()
  const ids: number[] = []
  try {
    const first = Image.prefetch('https://example.org/a', (id) => ids.push(id))
    getRuntime().dispose()
    getRuntime().dispose()
    await expect(first).resolves.toBe(false)
    expect(loader.abortImagePrefetch).toHaveBeenCalledExactlyOnceWith(ids[0])
    setup()
    const second = Image.prefetch('https://example.org/b', (id) => ids.push(id))
    expect(ids[1]).not.toBe(ids[0])
    Image.abortPrefetch(ids[0])
    expect(loader.abortImagePrefetch).toHaveBeenCalledTimes(1)
    loader.pending.get(ids[1])!(true)
    await expect(second).resolves.toBe(true)
  } finally {
    loader.restore()
  }
})

test('a new setup owns its pointer, portal, capabilities and safe-area listeners', async () => {
  const { getSafeArea, getPortal } = await import('thestralui/native')
  const { setupPlatformDriver, getPlatformDriver } = await import('thestralui/styling')
  const { installTestPortal } = await import('./nativePortalFixture')
  const runtime = getRuntime()
  runtime.dispose()
  const driver = { pseudo: { subscribe: vi.fn(() => () => {}) } }
  const safeArea = getSafeArea()
  const change = vi.fn()
  const media = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  try {
    setupPlatformDriver(driver)
    installTestPortal({ Portal: 'PortalItem', PortalHost: 'PortalHost' })
    const first = getNativeCapabilities()
    safeArea.set({ enabled: true, didSetup: true })
    const detach = safeArea.subscribe(change)
    setup()
    setup()
    expect(getNativeCapabilities()).toBe(first)
    expect(getPlatformDriver()).toBe(driver)
    expect(getPortal().ready).toBe(true)
    expect(safeArea.didSetup).toBe(true)
    runtime.dispose()
    setup()
    expect(getNativeCapabilities()).not.toBe(first)
    expect(getPlatformDriver()).toBeNull()
    expect(getPortal().ready).toBe(false)
    expect(safeArea.didSetup).toBe(false)
    safeArea.set({ enabled: true, didSetup: true })
    expect(change).not.toHaveBeenCalled()
    detach()
    expect(Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')).toEqual(media)
  } finally {
    runtime.dispose()
  }
})
