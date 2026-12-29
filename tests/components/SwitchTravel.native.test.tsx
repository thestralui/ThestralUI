import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { DirectionProvider } from 'thestralui/hooks'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const { I18nManager } = vi.hoisted(() => {
  const rn = require('react-native')
  rn.Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  rn.I18nManager ??= { isRTL: false }
  return rn
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  I18nManager,
  Switch: 'Switch',
  findNodeHandle: () => 42,
}))
const config = createThestralUI(defaultConfig)
const focus = vi.fn()
let tree: ReactTestRenderer
const mount = async (child: React.ReactNode) => {
  await act(async () => {
    tree = create(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>, {
      createNodeMock: () => ({ focus }),
    })
  })
  return tree.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  focus.mockClear()
})

function Example({ checked, dir }: { checked: boolean; dir: 'ltr' | 'rtl' }) {
  return (
    <Switch testID="track" dir={dir} checked={checked}>
      <Switch.Thumb testID="knob" width={18} />
    </Switch>
  )
}
test.each([
  ['ltr', undefined, 0],
  ['ltr', 14, 0],
  ['rtl', 48, -30],
] as const)(
  'changing selection in %s with track width %s respects the track bounds',
  async (dir, width, x) => {
    const root = await mount(<Example checked={false} dir={dir} />)
    const knob = () =>
      root.find((n) => Object.is(n.type, 'View') && n.props.testID === 'knob')
    if (width !== undefined) {
      const track = root
        .find((n) => Object.is(n.type, 'View') && n.props.testID === 'track')
        .find((n) => Object.is(n.type, 'View') && !n.props.testID && !!n.props.onLayout)
      await act(async () =>
        track.props.onLayout({ nativeEvent: { layout: { width, height: 20 } } })
      )
    }
    await act(async () =>
      tree.update(
        <ThestralUIProvider config={config}>
          <Example checked dir={dir} />
        </ThestralUIProvider>
      )
    )
    const style = Object.assign({}, ...[knob().props.style].flat(Infinity))
    const transforms = Object.assign({}, ...(style.transform ?? []))
    expect(transforms.translateX ?? 0).toBe(x)
  }
)

test('a taller drawn switch centers its thumb without changing checked or RTL travel', async () => {
  const directions = ['ltr', 'rtl'] as const
  const switches = (checked: boolean) =>
    directions.map((dir) => (
      <Switch
        key={dir}
        testID={dir}
        dir={dir}
        checked={checked}
        width={64}
        height={40}
        padding={2}
      >
        <Switch.Thumb testID={`thumb-${dir}`} width={18} height={18} />
      </Switch>
    ))
  const root = await mount(switches(false))
  for (const dir of directions) {
    const track = root
      .find((n) => Object.is(n.type, 'View') && n.props.testID === dir)
      .find((n) => Object.is(n.type, 'View') && !n.props.testID && !!n.props.onLayout)
    await act(async () =>
      track.props.onLayout({ nativeEvent: { layout: { width: 60, height: 36 } } })
    )
    const style = Object.assign({}, ...[track.props.style].flat(Infinity))
    expect(style.justifyContent).toBe('center')
  }
  await act(async () =>
    tree.update(<ThestralUIProvider config={config}>{switches(true)}</ThestralUIProvider>)
  )
  for (const dir of directions) {
    const thumb = root.find(
      (n) => Object.is(n.type, 'View') && n.props.testID === `thumb-${dir}`
    )
    const style = Object.assign({}, ...[thumb.props.style].flat(Infinity))
    const transforms = Object.assign({}, ...(style.transform ?? []))
    expect(transforms.translateX).toBe(dir === 'ltr' ? 42 : -42)
  }
})

test('drawn switch travel follows the device direction and respects explicit overrides', async () => {
  const previous = I18nManager.isRTL
  I18nManager.isRTL = true
  const switches = (checked: boolean) => {
    const control = (id: string, dir?: 'ltr' | 'rtl') => (
      <Switch testID={id} dir={dir} checked={checked}>
        <Switch.Thumb testID={`thumb-${id}`} width={18} />
      </Switch>
    )
    return (
      <>
        {control('device')}
        {control('local', 'ltr')}
        <DirectionProvider dir="ltr">
          {control('provider')}
          {control('override', 'rtl')}
        </DirectionProvider>
      </>
    )
  }
  try {
    const root = await mount(switches(false))
    const travel = { device: -42, local: 42, provider: 42, override: -42 }
    for (const id of Object.keys(travel)) {
      const track = root
        .find((n) => Object.is(n.type, 'View') && n.props.testID === id)
        .find((n) => Object.is(n.type, 'View') && !n.props.testID && !!n.props.onLayout)
      await act(async () =>
        track.props.onLayout({ nativeEvent: { layout: { width: 60, height: 36 } } })
      )
    }
    await act(async () =>
      tree.update(
        <ThestralUIProvider config={config}>{switches(true)}</ThestralUIProvider>
      )
    )
    for (const [id, distance] of Object.entries(travel)) {
      const thumb = root.find(
        (n) => Object.is(n.type, 'View') && n.props.testID === `thumb-${id}`
      )
      const style = Object.assign({}, ...[thumb.props.style].flat(Infinity))
      expect(Object.assign({}, ...style.transform).translateX, id).toBe(distance)
    }
  } finally {
    I18nManager.isRTL = previous
  }
})
