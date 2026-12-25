import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { createImage, Image } from '@thestralui/image'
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

test('iOS does not advertise unsupported prefetch cancellation', () => {
  expect(Image.abortPrefetch).toBeUndefined()
})

test('image hosts with cancellation receive their prefetch request ID', () => {
  const abortPrefetch = vi.fn()
  const Renderer = createImage({
    Component: Object.assign(() => null, { abortPrefetch }),
  })
  Renderer.abortPrefetch(42)
  expect(abortPrefetch).toHaveBeenCalledExactlyOnceWith(42)
})
