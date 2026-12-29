import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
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

test('asChild puts the binding on the supplied child', async () => {
  const root = await mount(
    <Switch asChild>
      <View testID="custom" />
    </Switch>
  )
  const child = root.find((n) => Object.is(n.type, 'View') && n.props.testID === 'custom')
  expect(child.props.role ?? child.props.accessibilityRole).toBe('switch')
  expect(child.props.onResponderGrant).toBeTypeOf('function')
})
