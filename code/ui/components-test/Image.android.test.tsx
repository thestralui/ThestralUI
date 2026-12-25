import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { createImage } from '@thestralui/image'
import React from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test } from 'vitest'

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
  const { Image: PlatformImage } = await import('@thestralui/image')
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
