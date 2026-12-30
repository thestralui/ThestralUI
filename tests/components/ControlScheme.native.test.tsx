import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: process.env.TEST_NATIVE_PLATFORM ?? 'ios', Version: 26 },
  useColorScheme: () => 'light',
  PlatformColor: (name: string) => 'device-' + name,
  Appearance: {
    getColorScheme: () => 'light',
    addChangeListener: () => ({ remove() {} }),
  },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function mount(children: React.ReactNode, scheme: 'light' | 'dark' = 'dark') {
  const scene = (
    <ThestralUIProvider config={config} defaultTheme={scheme}>
      {children}
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else tree = create(scene)
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
test('a system input follows the requested appearance across app theme changes', async () => {
  const choices = (
    <Select native defaultValue="a">
      <Select.Trigger />
      <Select.Item value="a">Alaska</Select.Item>
    </Select>
  )
  for (const scheme of ['dark', 'light'] as const) {
    await mount(choices, scheme)
    const picker = tree!.root.find(
      (n) => typeof n.type === 'string' && n.props.configuration?.kind
    )
    expect(picker.props.configuration.scheme).toBe(scheme)
  }
})
test('a system menu receives the app scheme before choosing its host colors', async () => {
  const host = vi.fn((_props: { colorScheme?: string }) => null)
  registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView: host }))
  const { Menu } = createNativeMenu('Menu')
  const commands = (
    <Menu>
      <Menu.Trigger>
        <View />
      </Menu.Trigger>
      <Menu.Content>
        <Menu.Item key="share">Share</Menu.Item>
      </Menu.Content>
    </Menu>
  )
  for (const scheme of ['dark', 'light'] as const) {
    await mount(commands, scheme)
    expect(host.mock.lastCall?.[0].colorScheme).toBe(scheme)
  }
})
