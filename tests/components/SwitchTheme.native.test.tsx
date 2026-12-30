import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { createSwitch } from '@thestralui/ui/components/forms/switch/index'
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

test('a custom drawn switch frame receives labeledBy on native', async () => {
  const Frame = vi.fn((_props: Record<string, unknown>) => <View />)
  const Custom = createSwitch({ Frame })
  await mount(<Custom labeledBy="field-label" />)
  expect(Frame.mock.calls.at(-1)?.[0].labeledBy).toBe('field-label')
})

test.each([
  ['green', 'green'],
  [null, null],
] as const)(
  'a checked switch resolves an explicit active theme of %s',
  async (activeTheme, expected) => {
    const Frame = vi.fn((_props: Record<string, unknown>) => <View />)
    const Custom = createSwitch({ Frame, activeTheme: 'blue' })
    await mount(<Custom theme="red" checked activeTheme={activeTheme} />)
    expect(Frame.mock.calls.at(-1)?.[0].theme).toBe(expected)
  }
)
