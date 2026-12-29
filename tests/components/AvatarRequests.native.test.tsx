import { act, render } from '@testing-library/react-native'
import { Avatar, createAvatarScope } from '@thestralui/ui/components/media/avatar/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { Circle, Square } from '@thestralui/ui/components/layout/shapes/index'
import { Image as Host } from 'react-native'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
function wrapper({ children }: React.PropsWithChildren) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>
  )
}
const useFirst = createAvatarScope()
const useSecond = createAvatarScope()

test('native request metadata survives the Avatar wrapper', () => {
  const source = {
    uri: 'photo',
    headers: { Authorization: 'one' },
    method: 'POST',
    cache: 'reload',
    scale: 3,
  } as const
  const view = render(
    <Avatar>
      <Avatar.Image source={source} />
    </Avatar>,
    { wrapper }
  )
  expect(view.UNSAFE_getByType(Host).props.source).toEqual(source)
})

test('Avatar forwards each image event and also updates the fallback', () => {
  const onLoad = vi.fn(),
    onError = vi.fn()
  const view = render(
    <Avatar>
      <Avatar.Image src="photo" onLoad={onLoad} onError={onError} />
      <Avatar.Fallback testID="fallback" />
    </Avatar>,
    { wrapper }
  )
  const image = view.UNSAFE_getByType(Host)
  act(() => image.props.onLoad({ nativeEvent: { source: { width: 40, height: 32 } } }))
  expect(view.queryByTestId('fallback')).toBeNull()
  act(() => image.props.onError({ nativeEvent: { error: 'missing' } }))
  expect(view.getByTestId('fallback')).toBeTruthy()
  expect(onLoad).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'load',
      target: { naturalWidth: 40, naturalHeight: 32 },
    })
  )
  expect(onError).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' }))
})

test('a pending or failed image cannot intercept fallback touches', () => {
  const view = render(
    <Avatar>
      <Avatar.Image src="photo" />
      <Avatar.Fallback testID="fallback" />
    </Avatar>,
    { wrapper }
  )
  const image = view.UNSAFE_getByType(Host)
  const ignoresTouches = () => {
    let layer = image.parent
    while (layer && typeof layer.type !== 'string') layer = layer.parent
    const style = Object.assign({}, ...[layer?.props.style].flat(Infinity))
    return (layer?.props.pointerEvents ?? style.pointerEvents) === 'none'
  }
  expect(ignoresTouches()).toBe(true)
  act(() => image.props.onError({}))
  expect(ignoresTouches()).toBe(true)
  act(() => image.props.onLoad({}))
  expect(ignoresTouches()).toBe(false)
})

test('srcSet alone mounts an Avatar request', () => {
  const view = render(
    <Avatar>
      <Avatar.Image srcSet="photo.png 2x" />
    </Avatar>,
    { wrapper }
  )
  expect(view.UNSAFE_getByType(Host).props.source.uri).toBe('photo.png')
})

test('changing only srcSet restores fallback until the current request loads', () => {
  const scene = (url: string) => (
    <Avatar>
      <Avatar.Image src="backup" srcSet={url + ' 2x'} />
      <Avatar.Fallback testID="fallback" />
    </Avatar>
  )
  const view = render(scene('first'), { wrapper })
  const oldLoad = view.UNSAFE_getByType(Host).props.onLoad
  act(() => oldLoad({}))
  expect(view.queryByTestId('fallback')).toBeNull()
  view.rerender(scene('next'))
  act(() => oldLoad({}))
  expect(view.getByTestId('fallback')).toBeTruthy()
  act(() => view.UNSAFE_getByType(Host).props.onLoad({}))
  expect(view.queryByTestId('fallback')).toBeNull()
})

test('removing a loaded image restores its fallback', () => {
  const scene = (show: boolean) => (
    <Avatar>
      {show && <Avatar.Image src="photo" />}
      <Avatar.Fallback testID="fallback" />
    </Avatar>
  )
  const view = render(scene(true), { wrapper })
  act(() => view.UNSAFE_getByType(Host).props.onLoad({}))
  expect(view.queryByTestId('fallback')).toBeNull()
  view.rerender(scene(false))
  expect(view.getByTestId('fallback')).toBeTruthy()
})

test('a loaded avatar follows its scope and releases the previous provider', () => {
  function Scene({ second }: { second: boolean }) {
    const a = useFirst(undefined),
      b = useSecond(undefined)
    return (
      <Avatar {...a}>
        <Avatar.Fallback {...a} testID="first" />
        <Avatar {...b}>
          <Avatar.Image {...(second ? b : a)} src="photo" />
          <Avatar.Fallback {...b} testID="second" />
        </Avatar>
      </Avatar>
    )
  }
  const view = render(<Scene second={false} />, { wrapper })
  act(() => view.UNSAFE_getByType(Host).props.onLoad({}))
  expect(view.queryByTestId('first')).toBeNull()
  view.rerender(<Scene second />)
  expect(view.getByTestId('first')).toBeTruthy()
  expect(view.queryByTestId('second')).toBeNull()
})

test('initials fit the avatar frame when the device font grows', () => {
  const view = render(
    <Avatar size={24}>
      <Avatar.Fallback>
        <Text>JD</Text>
      </Avatar.Fallback>
    </Avatar>,
    { wrapper }
  )
  const initials = view.getByText('JD')
  expect(initials.props).toMatchObject({ adjustsFontSizeToFit: true, numberOfLines: 1 })
  expect(initials.props.allowFontScaling).not.toBe(false)
})

test('default Avatar and true-sized shapes have a nonempty square frame', () => {
  const view = render(
    <>
      <Avatar testID="avatar" />
      <Square size={true} testID="square" />
      <Circle size={true} testID="circle" />
    </>,
    { wrapper }
  )
  for (const id of ['avatar', 'square', 'circle']) {
    const style = Object.assign({}, ...[view.getByTestId(id).props.style].flat(Infinity))
    expect(style.width).toBeGreaterThan(0)
    expect(style.height).toBe(style.width)
  }
})

test('equivalent source arrays keep a loaded avatar until a candidate changes', () => {
  const scene = (uri: string) => (
    <Avatar>
      <Avatar.Image source={[{ uri, width: 40, height: 40 }]} />
      <Avatar.Fallback testID="fallback" />
    </Avatar>
  )
  const view = render(scene('photo'), { wrapper })
  act(() => view.UNSAFE_getByType(Host).props.onLoad({}))
  view.rerender(scene('photo'))
  expect(view.queryByTestId('fallback')).toBeNull()
  view.rerender(scene('next'))
  expect(view.queryByTestId('fallback')).toBeTruthy()
})

test('legacy resizeMode replaces the default avatar crop', () => {
  const view = render(
    <Avatar>
      <Avatar.Image src="photo" resizeMode="contain" />
    </Avatar>,
    { wrapper }
  )
  expect(view.UNSAFE_getByType(Host).props.resizeMode).toBe('contain')
})

test('removing a pending fallback delay exposes the fallback immediately', () => {
  const scene = (delay?: number) => (
    <Avatar>
      <Avatar.Fallback delay={delay} testID="fallback" />
    </Avatar>
  )
  const view = render(scene(60_000), { wrapper })
  expect(view.queryByTestId('fallback')).toBeNull()
  view.rerender(scene())
  expect(view.queryByTestId('fallback')).toBeTruthy()
})

test('the fallback stays hidden while any mounted image is loaded', () => {
  const scene = (first: boolean) => (
    <Avatar>
      {first && <Avatar.Image src="photo" />}
      <Avatar.Image src="other" />
      <Avatar.Fallback testID="fallback" />
    </Avatar>
  )
  const view = render(scene(true), { wrapper })
  const [first, second] = view.UNSAFE_getAllByType(Host)
  act(() => first.props.onLoad({}))
  act(() => second.props.onError({}))
  expect(view.queryByTestId('fallback')).toBeNull()
  view.rerender(scene(false))
  expect(view.queryByTestId('fallback')).toBeTruthy()
})

test('each valid request reports loading before settlement', () => {
  const change = vi.fn()
  const scene = (src: string) => (
    <Avatar>
      <Avatar.Image src={src} onLoadingStatusChange={change} />
    </Avatar>
  )
  const view = render(scene('first'), { wrapper })
  act(() => view.UNSAFE_getByType(Host).props.onLoad({}))
  view.rerender(scene('second'))
  act(() => view.UNSAFE_getByType(Host).props.onError({}))
  expect(change.mock.calls.flat()).toEqual(['loading', 'loaded', 'loading', 'error'])
})
