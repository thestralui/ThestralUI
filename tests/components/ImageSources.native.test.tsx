import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { getNativeCapabilities } from 'thestralui/styling'
import { createImage, Image } from '@thestralui/ui/components/media/image/index'
import { Image as Host, PixelRatio } from 'react-native'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

function mount(props: React.ComponentProps<typeof Image>) {
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Image {...props} />
    </ThestralUIProvider>
  ).UNSAFE_getByType(Host).props
}

test('width candidates are resolved against the native frame without forwarding srcSet', () => {
  const width = 200 / PixelRatio.get()
  const host = mount({
    width,
    src: 'backup',
    srcSet: 'small 120w, medium 240w, large 360w',
  })
  expect(host.srcSet).toBeUndefined()
  expect(host.source.uri).toBe('medium')
  const fallback = mount({ src: 'backup', srcSet: 'broken 0w' })
  expect(fallback.srcSet).toBeUndefined()
  expect(fallback.source.uri).toBe('backup')
})

test.each(['onLoad', 'onError'] as const)(
  '%s retains native details and event methods',
  (callback) => {
    const handle = vi.fn()
    const host = mount({ src: 'photo', [callback]: handle })
    const nativeEvent =
      callback === 'onLoad'
        ? { source: { uri: 'photo', width: 200, height: 100 } }
        : { error: 'Not found', responseCode: 404 }
    const event = { nativeEvent, currentTarget: 42, preventDefault: vi.fn() }
    host[callback](event)
    const received = handle.mock.calls[0][0]
    expect(received.nativeEvent).toBe(nativeEvent)
    expect(received.currentTarget).toBe(42)
    received.preventDefault()
    expect(event.preventDefault).toHaveBeenCalledOnce()
    if (callback === 'onLoad') expect(received.target.naturalWidth).toBe(200)
  }
)

test('an empty src does not create an empty native URI', () => {
  expect(mount({ src: '' }).source).toBeUndefined()
  expect(mount({ src: '', source: { uri: 'backup' } }).source).toEqual({ uri: 'backup' })
})

test('iOS queues each prefetch before reporting the ID and aborts only that request', async () => {
  const bridge = getNativeCapabilities().modules.ThestralBehaviours
  const pending = new Map<number, (ok: boolean) => void>()
  const prefetchImage = vi.fn(
    (_url: string, id: number) =>
      new Promise<boolean>((resolve) => {
        pending.set(id, resolve)
      })
  )
  const abortImagePrefetch = vi.fn((id: number) => pending.get(id)?.(false))
  Object.assign(bridge, { prefetchImage, abortImagePrefetch })
  try {
    const ids: number[] = []
    const first = Image.prefetch('https://example.org/a', (id) => ids.push(id))
    // Both package entries can have requests outstanding on the same loader.
    vi.resetModules()
    await import('./configure')
    const { Image: secondEntry } =
      await import('@thestralui/ui/components/media/image/index')
    const second = secondEntry.prefetch('https://example.org/b', (id) => {
      ids.push(id)
      Image.abortPrefetch(id)
    })
    expect(ids).toHaveLength(2)
    expect(ids[0]).not.toBe(ids[1])
    expect(prefetchImage.mock.calls).toEqual([
      ['https://example.org/a', ids[0]],
      ['https://example.org/b', ids[1]],
    ])
    expect(abortImagePrefetch).toHaveBeenCalledExactlyOnceWith(ids[1])
    pending.get(ids[0])!(true)
    await expect(Promise.all([first, second])).resolves.toEqual([true, false])
  } finally {
    delete bridge.prefetchImage
    delete bridge.abortImagePrefetch
    vi.resetModules()
  }
})

test('image hosts with cancellation receive their prefetch request ID', () => {
  const abortPrefetch = vi.fn()
  const Renderer = createImage({
    Component: Object.assign(() => null, { abortPrefetch }),
  })
  Renderer.abortPrefetch(42)
  expect(abortPrefetch).toHaveBeenCalledExactlyOnceWith(42)
})
