import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const android = process.env.TEST_NATIVE_PLATFORM === 'android'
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
const layout = { nativeEvent: { layout: { x: 5, y: 1, width: 52, height: 32 } } }
const platformHost = () =>
  tree.root.find(
    (node) =>
      typeof node.type === 'string' &&
      (android
        ? Object.is(node.type, 'MaterialInputView')
        : Object.is(node.type, 'Switch'))
  )

const targets = () =>
  tree.root.findAll(
    (n) =>
      Object.is(n.type, 'View') &&
      n.props.accessible === false &&
      !!n.props.onResponderGrant
  )
test('hit slop creates a matching target', async () => {
  await mount(<Switch native hitSlop={12} />)
  await act(async () => platformHost().props.onLayout(layout))
  expect(targets()[0]?.props.hitSlop).toBe(12)
})
test('a disabled pointer target leaves no active supplemental target', async () => {
  await mount(<Switch native hitSlop={12} nativeProps={{ pointerEvents: 'none' }} />)
  await act(async () => platformHost().props.onLayout(layout))
  expect(targets()).toHaveLength(0)
})
test('the supplemental target follows an OS transform', async () => {
  await mount(
    <Switch
      native
      hitSlop={12}
      nativeProps={{ style: { transform: [{ scale: 1.5 }] } }}
    />
  )
  await act(async () => platformHost().props.onLayout(layout))
  const style = Object.assign({}, ...[targets()[0].props.style].flat(Infinity))
  expect(style.transform).toContainEqual({ scale: 1.5 })
})
