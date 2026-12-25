import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View, Text } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { Popover } from '@thestralui/popover'
import { PortalProvider } from '@thestralui/portal'
import { Sheet } from '@thestralui/sheet'
import { SystemPresentation } from '@thestralui/sheet/system-presentation'
import { isNativeHost } from './nativeRendererHost'
import type { ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26, isPad: true },
  findNodeHandle: (n: { id?: string }) => (n?.id === 'opener' ? 27 : null),
  useColorScheme: () => 'light',
  useWindowDimensions: () => ({ width: 960, height: 1080, scale: 2, fontScale: 1 }),
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function mount(children: ReactNode) {
  const scene = (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <PortalProvider>{children}</PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else
      tree = create(scene, {
        createNodeMock: (n) => ({
          id: (n.props as { testID?: string }).testID,
          focus: vi.fn(),
          measure: vi.fn(),
          measureInWindow: vi.fn(),
        }),
      })
  })
}
function host() {
  return tree!.root.find((n) => isNativeHost(n, 'PresentationContentView'))
}
function scroll() {
  return host().findAll((n) => typeof n.type === 'string' && /scrollview/i.test(n.type))
}
function item(id: string) {
  return host().find((n) => typeof n.type === 'string' && n.props.testID === id)
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.restoreAllMocks()
})
test('a programmatic popover uses the mounted trigger as its UIKit anchor', async () => {
  await mount(
    <Popover native open>
      <Popover.Trigger testID="opener">
        <Text>Details</Text>
      </Popover.Trigger>
      <Popover.Content>
        <View />
      </Popover.Content>
    </Popover>
  )
  expect(host().props.anchorTag).toBe(27)
})
test('a fitted native dialog waits for an actual body height before opening', async () => {
  await mount(
    <SystemPresentation kind="dialog" open onOpenChange={vi.fn()}>
      <View height={210} />
    </SystemPresentation>
  )
  expect(host().props.open).toBe(false)
  await act(async () => scroll()[0].props.onContentSizeChange(350, 210))
  expect(host().props).toMatchObject({ open: true, fitHeight: 210 })
})
