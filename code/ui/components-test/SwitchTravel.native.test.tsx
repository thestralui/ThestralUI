import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Switch } from '@thestralui/switch'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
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
