import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { PortalProvider } from '@thestralui/portal'
import { Sheet } from '@thestralui/sheet'
import { getSafeArea } from '@thestralui/native'
import type { ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { isNativeHost } from './nativeRendererHost'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
const safe = getSafeArea(),
  initial = { ...safe.state }
async function mount(children: ReactNode) {
  const scene = (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <PortalProvider>{children}</PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else tree = create(scene)
  })
}
function style(id: string) {
  const item = tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
  return Object.assign({}, ...[item.props.style].flat(Infinity))
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  safe.set(initial)
  vi.restoreAllMocks()
})
test('a drawn sheet clears the bottom system inset without overriding explicit padding', async () => {
  const insets = { left: 0, right: 0, top: 48, bottom: 34 }
  safe.set({
    enabled: true,
    useSafeAreaInsets: () => insets,
    initialMetrics: { insets, frame: { x: 0, y: 0, width: 390, height: 840 } },
  })
  const panel = (padding?: number) => (
    <Sheet modal open>
      <Sheet.Container
        testID="sheet"
        {...(padding !== undefined && { paddingBottom: padding })}
      >
        <View />
      </Sheet.Container>
    </Sheet>
  )
  await mount(panel())
  expect(style('sheet').paddingBottom).toBe(34)
  await mount(panel(51))
  expect(style('sheet').paddingBottom).toBe(51)
})
test('an inline sheet background never spills below its container', async () => {
  await mount(
    <Sheet open modal={false}>
      <Sheet.Background testID="paint" />
      <Sheet.Container>
        <View />
      </Sheet.Container>
    </Sheet>
  )
  await act(async () => {
    for (const n of tree!.root.findAll(
      (n) => typeof n.type === 'string' && typeof n.props.onLayout === 'function'
    )) {
      n.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 240 } },
      })
    }
  })
  expect(style('paint').bottom).toBe(0)
})
test('a live native sheet permits background scrolling unless the owner requests a blocking modal', async () => {
  const scene = (props: { modal?: boolean; disableRemoveScroll?: boolean }) => (
    <Sheet native open {...props}>
      <Sheet.Container>
        <View />
      </Sheet.Container>
    </Sheet>
  )
  await mount(scene({ modal: true }))
  const host = () =>
    tree!.root.find((node) => isNativeHost(node, 'PresentationContentView'))
  const initial = host()
  for (const [props, allowed] of [
    [{ modal: true }, false],
    [{ modal: false }, true],
    [{}, true],
    [{ modal: true, disableRemoveScroll: true }, true],
    [{ modal: true, disableRemoveScroll: false }, false],
  ] as const) {
    await mount(scene(props))
    expect(host()).toBe(initial)
    expect(host().props.open).toBe(true)
    expect(host().props.allowBackgroundInteraction).toBe(allowed)
  }
})
