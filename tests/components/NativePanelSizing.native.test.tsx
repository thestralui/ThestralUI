import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View, Text } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { PortalProvider } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { SystemPresentation } from '@thestralui/ui/components/overlays/presentation/system-presentation'
import { isNativeHost } from './nativeRendererHost'
import { memo, type ReactNode } from 'react'
import { FlatList } from 'react-native'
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

test('a native popover measures intrinsic width independently from scroll extent', async () => {
  await mount(
    <SystemPresentation kind="popover" anchorID="save" open onOpenChange={vi.fn()}>
      <View width={167} />
    </SystemPresentation>
  )
  await act(async () => scroll()[0].props.onContentSizeChange(960, 240))
  const natural = scroll()[0].find(
    (n) =>
      typeof n.type === 'string' &&
      n.props.onLayout &&
      Object.assign({}, ...[n.props.style].flat(Infinity)).alignSelf === 'flex-start'
  )
  await act(async () =>
    natural.props.onLayout({ nativeEvent: { layout: { width: 167, height: 240 } } })
  )
  expect(host().props.fitWidth).toBe(167)
})
test('an existing virtualized list keeps ownership of native vertical scrolling', async () => {
  function VirtualizedList() {
    return <View testID="list" />
  }
  await mount(
    <SystemPresentation kind="dialog" open onOpenChange={vi.fn()}>
      <View>
        <VirtualizedList />
      </View>
    </SystemPresentation>
  )
  expect(item('list')).toBeDefined()
  expect(scroll()).toHaveLength(0)
})
test('a memoized native list owns only its own scroll axis', async () => {
  const List = memo(FlatList)
  const panel = (horizontal: boolean) => (
    <SystemPresentation kind="popover" anchorID="list-opener" open onOpenChange={vi.fn()}>
      <List
        testID="recommendations"
        data={[]}
        renderItem={() => null}
        horizontal={horizontal}
      />
    </SystemPresentation>
  )
  await mount(panel(false))
  expect(item('recommendations')).toBeDefined()
  expect(scroll()).toHaveLength(0)
  await mount(panel(true))
  expect(scroll()).toHaveLength(1)
})
test('fit sheets with static content provide a bounded vertical scroll viewport', async () => {
  await mount(
    <Sheet native open snapPointsMode="fit">
      <Sheet.Container>
        <View height={1800} testID="body" />
      </Sheet.Container>
    </Sheet>
  )
  expect(scroll()).toHaveLength(1)
  expect(item('body')).toBeDefined()
})
test('a system popover does not pass app entry and exit transitions into its body', async () => {
  await mount(
    <Popover native open anchorID="save">
      <Popover.Content testID="panel" transition="100ms" lazyMount>
        <View />
      </Popover.Content>
    </Popover>
  )
  const panel = host().findAll((n) => n.props.testID === 'panel')
  expect(panel.some((n) => n.props.transition === '100ms' || n.props.lazyMount)).toBe(
    false
  )
})

test('a requested dark scheme reaches sheets and popovers over a light device', async () => {
  await mount(
    <Sheet native open>
      <Sheet.Container>
        <View />
      </Sheet.Container>
    </Sheet>
  )
  expect(host().props.appearance).toBe('dark')
  await mount(
    <Popover native open anchorID="save">
      <Popover.Content>
        <View />
      </Popover.Content>
    </Popover>
  )
  expect(host().props.appearance).toBe('dark')
})

test('a native sheet passes its accessible name into the system content root', async () => {
  await mount(
    <Sheet native open aria-label="Details">
      <Sheet.Container>
        <View />
      </Sheet.Container>
    </Sheet>
  )
  expect(
    host().findAll(
      (n) => typeof n.type === 'string' && n.props.accessibilityLabel === 'Details'
    )
  ).toHaveLength(1)
})
test('a native dialog title names its presentation without grouping the actions', async () => {
  await mount(
    <Dialog native open>
      <Dialog.Portal>
        <Dialog.Content>
          <Dialog.Title>Send invitation</Dialog.Title>
          <View testID="button" role="button" />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  expect(
    host().findAll(
      (n) =>
        typeof n.type === 'string' && n.props.accessibilityLabel === 'Send invitation'
    )
  ).not.toHaveLength(0)
  expect(item('button')).toBeDefined()
})
