import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  createTokens,
  style,
  ThestralUIProvider,
} from 'thestralui/styling'
import { createImage, Image } from '@thestralui/ui/components/media/image/index'
import { Image as Host, PixelRatio } from 'react-native'
import { expect, test, vi } from 'vitest'

const defaults = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...defaults,
  tokens: {
    ...defaults.tokens,
    ...createTokens({ width: { 4: 128 }, height: { 4: 96 } }),
  },
})
const piece = style({ opacity: 0.4 })
function mount(image: React.ReactElement) {
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {image}
    </ThestralUIProvider>
  ).UNSAFE_getByType(Host).props
}

function frame(props: Record<string, unknown>) {
  return Object.assign({}, ...[props.style].flat(Infinity))
}

test('a numeric src beats an outdated source', () => {
  expect(mount(<Image src={31} source={{ uri: 'old.jpg' }} />).source).toBe(31)
})

test('an absent source leaves custom renderer defaults available', () => {
  const Renderer = createImage({ Component: Host })
  expect(mount(<Renderer />).source).toBeUndefined()
})

test('image dimensions and sibling styles survive a reusable style piece', () => {
  const props = mount(
    <Image src="a" width={96} height={72} style={[piece, { top: 3 }]} />
  )
  expect(frame(props)).toMatchObject({ width: 96, height: 72, top: 3, opacity: 0.4 })
})

test('deeply nested native image styles are kept in order', () => {
  const props = mount(
    <Image src="a" style={[[[{ left: 4, width: 30 }]], { width: 20 }]} />
  )
  expect(frame(props)).toMatchObject({ left: 4, width: 20 })
})

test('inline dimensions and individual corners win over image defaults', () => {
  const props = mount(
    <Image
      src="a"
      width={96}
      height={72}
      borderRadius={10}
      style={{ width: 48, height: 36, borderTopLeftRadius: 2 }}
    />
  )
  expect(frame(props)).toMatchObject({
    width: 48,
    height: 36,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 10,
  })
})

test('transforms see final frame geometry including shorthand and style overrides', () => {
  const Renderer = createImage({
    Component: Host,
    transformSource: ({ width, height }) => ({ uri: width + 'x' + height }),
  })
  const props = mount(<Renderer {...{ w: 64 }} height={40} style={{ height: 32 }} />)
  expect(props.source).toEqual({ uri: '64x32' })
})

test('property tokens resolve before size tokens in both the source and frame', () => {
  const Renderer = createImage({
    Component: Host,
    transformSource: ({ width, height }) => ({ uri: width + 'x' + height }),
  })
  const props = mount(<Renderer width="4" height="4" />)
  expect([props.source.uri, frame(props).width, frame(props).height]).toEqual([
    '128x96',
    128,
    96,
  ])
})

test('image tint accepts a theme token', () => {
  const props = mount(<Image src="a" tintColor="background" />)
  const tint = props.tintColor ?? frame(props).tintColor
  expect(tint?.dynamic?.light ?? tint).toBe(config.themes.light.background.val)
})

test('image load handlers see flat renderer dimensions', () => {
  const onLoad = vi.fn()
  const Renderer = createImage({ Component: Host })
  const props = mount(<Renderer src="a" onLoad={onLoad} />)
  props.onLoad({ width: 320, height: 200 })
  expect(onLoad.mock.calls[0][0].target).toMatchObject({
    naturalWidth: 320,
    naturalHeight: 200,
  })
})

test('adapter methods retain the original receiver', async () => {
  const renderer = Object.assign(() => null, {
    width: 44,
    async getSize(_url: string) {
      return { width: this.width, height: 22 }
    },
  })
  const Renderer = createImage({ Component: renderer })
  expect(await Renderer.getSize('a')).toEqual({ width: 44, height: 22 })
})

test('an adapter without prefetch does not advertise a no-op', () => {
  const Renderer = createImage({ Component: () => null })
  expect('prefetch' in Renderer).toBe(false)
})

test('density selection uses the display scale even without explicit dimensions', () => {
  const density = PixelRatio.get()
  expect(density).toBeGreaterThan(1)
  const result = mount(<Image srcSet={`a.png 1x, b.png ${density}x`} />)
  expect(result.source).toEqual({ uri: 'b.png', scale: density })
})

test('commas inside image URLs remain part of the selected candidate', () => {
  const uri = 'https://cdn.example/a,b.jpg?crop=20,40'
  const result = mount(<Image srcSet={`${uri} 3x`} />)
  expect(result.source).toEqual({ uri, scale: 3 })
})

test.each([
  ['none', 'none'],
  ['scale-down', 'center'],
] as const)(
  'native objectFit %s preserves intrinsic size when requested',
  (objectFit, mode) => {
    const props = mount(<Image src="a" objectFit={objectFit} />)
    expect(props.resizeMode ?? frame(props).resizeMode).toBe(mode)
    expect(frame(props).objectFit).toBeUndefined()
  }
)
