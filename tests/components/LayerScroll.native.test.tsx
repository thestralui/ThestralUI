import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { PortalProvider } from 'thestralui/unstyled'
import { ScrollView } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  useWindowDimensions: () => ({ width: 320, height: 568, fontScale: 1, scale: 2 }),
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
})
test.each([
  ['dialog', Dialog],
  ['alert', AlertDialog],
] as const)(
  'a tall drawn %s keeps the last action inside a bounded scroll view',
  async (_name, Root) => {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <PortalProvider>
            <Root defaultOpen>
              <Root.Portal>
                <Root.Content>
                  <View height={1300} />
                  <View testID="last-action" />
                </Root.Content>
              </Root.Portal>
            </Root>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    const scroll = tree.root.findByType(ScrollView)
    const style = Object.assign({}, ...[scroll.props.style].flat(Infinity))
    expect(style.maxHeight).toBe('100%')
    expect(scroll.findByProps({ testID: 'last-action' })).toBeDefined()
  }
)
test('drawn Menu.ScrollView bounds long command lists to the window', async () => {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <Menu native={false} open>
          <Menu.Trigger>
            <View />
          </Menu.Trigger>
          <Menu.Content>
            <Menu.ScrollView>
              {Array.from({ length: 30 }, (_, i) => (
                <Menu.Item key={String(i)} testID={'command-' + i}>
                  Share
                </Menu.Item>
              ))}
            </Menu.ScrollView>
          </Menu.Content>
        </Menu>
      </ThestralUIProvider>
    )
  })
  const scroll = tree.root.findByType(ScrollView)
  const style = Object.assign({}, ...[scroll.props.style].flat(Infinity))
  expect(style.maxHeight).toBeGreaterThan(0)
  expect(style.maxHeight).toBeLessThanOrEqual(568)
  expect(scroll.findByProps({ testID: 'command-29' })).toBeDefined()
})
