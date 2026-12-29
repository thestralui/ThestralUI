import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ThestralUIProvider,
  createThestralUI,
  getNativeCapabilities,
} from 'thestralui/styling'
import { createImage } from '@thestralui/ui/components/media/image/index'
import React from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  findNodeHandle: (host: { tag: number }) => host.tag,
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
// Real React Native images expose this static method. Without it styled()
// uses the generic view path and misses the Android image prop contract.
const NativeImage = Object.assign(
  React.forwardRef<any, any>((props, ref) =>
    React.createElement('image-host', { ...props, ref })
  ),
  { getSizeWithHeaders() {} }
)
const Image = createImage({ Component: NativeImage })

test('Android image styles override packaged dimensions on entry and resize', async () => {
  let renderer!: TestRenderer.ReactTestRenderer
  const scene = (width: number, height: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Image source={17} defaultSource={17} objectFit="cover" w={width} h={height} />
      <Image src={17} width="100%" height="50%" />
      <Image source={17} />
    </ThestralUIProvider>
  )
  const verify = async (width: number, height: number) => {
    await act(async () => {
      if (renderer) renderer.update(scene(width, height))
      else renderer = TestRenderer.create(scene(width, height))
    })
    const [poster, relative, original] = renderer.root.findAllByType('image-host' as any)
    // Android takes top-level dimensions only when the asset has none.
    // The authored style is applied after the intrinsic source dimensions.
    const frame = (host: TestRenderer.ReactTestInstance) =>
      Object.assign({ width: 854, height: 366 }, ...[host.props.style].flat(Infinity))
    expect(frame(poster!)).toMatchObject({ width, height })
    expect(poster!.props).toMatchObject({
      source: 17,
      defaultSource: 17,
      resizeMode: 'cover',
    })
    expect(relative!.props.source).toBe(17)
    expect(frame(relative!)).toMatchObject({ width: '100%', height: '50%' })
    expect(frame(original!)).toMatchObject({ width: 854, height: 366 })
  }
  try {
    await verify(807.33, 346)
    await verify(826.25, 354.1)
  } finally {
    await act(async () => renderer?.unmount())
  }
})

test('Android passes srcSet dimensions to the loader and resolves relative frames by density', async () => {
  const { Image: PlatformImage } =
    await import('@thestralui/ui/components/media/image/index')
  const { Image: Host } = await import('react-native')
  const pair = 'asset:/matrix.png 1x, asset:/matrix2.png 2x'
  const data = 'data:image/png;base64,AAAA'
  let renderer!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      renderer = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PlatformImage width={120} height={60} srcSet={pair} />
          <PlatformImage width="100%" height="100%" srcSet={pair} />
          <PlatformImage width={120} height={60} srcSet={data + ' 1x'} />
        </ThestralUIProvider>
      )
    })
    const [sized, relative, inline] = renderer.root.findAllByType(Host)
    expect(sized.props.srcSet).toBeUndefined()
    expect(sized.props.source).toEqual([
      { uri: 'asset:/matrix.png', scale: 1, width: 120, height: 60 },
      { uri: 'asset:/matrix2.png', scale: 2, width: 120, height: 60 },
    ])
    expect(relative.props.srcSet).toBeUndefined()
    expect(relative.props.source).toEqual({ uri: 'asset:/matrix2.png', scale: 2 })
    expect(inline.props.source).toEqual([{ uri: data, scale: 1, width: 120, height: 60 }])
  } finally {
    await act(async () => renderer?.unmount())
  }
})

test('contained native photos keep the loader and receive Android fit geometry on load', async () => {
  const { Image: PlatformImage } =
    await import('@thestralui/ui/components/media/image/index')
  const { Image: Host } = await import('react-native')
  const module = getNativeCapabilities().modules.ThestralComponents
  const previous = module.fitImage
  const fit = vi.fn(async (_tag: number) => {})
  module.fitImage = fit
  const onLoad = vi.fn()
  const onLoadEnd = vi.fn()
  const photo = { uri: 'https://example.org/photo.jpg' }
  let renderer!: TestRenderer.ReactTestRenderer
  try {
    await act(async () => {
      renderer = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PlatformImage
            source={photo}
            objectFit="contain"
            onLoad={onLoad}
            onLoadEnd={onLoadEnd}
          />
          <PlatformImage source={photo} objectFit="cover" />
          <Image source={photo} objectFit="contain" />
        </ThestralUIProvider>
      )
    })
    const [contained, cropped] = renderer.root.findAllByType(Host)
    const custom = renderer.root.findByType('image-host' as never)
    expect(contained.props.source).toEqual(photo)
    expect(contained.props.onLoadEnd).toBe(onLoadEnd)
    expect(cropped.props.onLoad).toBeUndefined()
    expect(custom.props.onLoad).toBeUndefined()
    const event = {
      currentTarget: { tag: 37 },
      nativeEvent: { source: { width: 120, height: 90 } },
    }
    contained.props.onLoad(event)
    expect(fit).toHaveBeenCalledExactlyOnceWith(37)
    expect(onLoad).toHaveBeenCalledExactlyOnceWith({
      type: 'load',
      target: { naturalWidth: 120, naturalHeight: 90 },
    })
  } finally {
    module.fitImage = previous
    await act(async () => renderer?.unmount())
  }
})
