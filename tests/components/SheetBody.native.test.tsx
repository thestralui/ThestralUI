import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, styled, ThestralUIProvider, View } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { getSafeArea } from 'thestralui/native'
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

test('an inline native sheet accepts an explicit background scrolling request', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  await mount(
    <Sheet native open modal={false} disableRemoveScroll>
      <Sheet.Container>
        <View />
      </Sheet.Container>
    </Sheet>
  )
  const host = tree!.root.find((node) => isNativeHost(node, 'PresentationContentView'))
  expect(host.props.allowBackgroundInteraction).toBe(true)
  expect(warn.mock.calls.flat().join(' ')).not.toMatch(/modal.*disableRemoveScroll/)
})

test('a styled sheet clips custom content to its top corners', async () => {
  const { Sheet: StyledSheet } = await import('thestralui')
  await mount(
    <StyledSheet open modal={false}>
      <StyledSheet.Background testID="paint" />
      <StyledSheet.Container testID="body">
        <View backgroundColor="#ffffff" />
      </StyledSheet.Container>
    </StyledSheet>
  )
  expect(style('paint').borderTopLeftRadius).toBeGreaterThan(0)
  expect(style('body')).toMatchObject({
    overflow: 'hidden',
    borderTopLeftRadius: style('paint').borderTopLeftRadius,
    borderTopRightRadius: style('paint').borderTopRightRadius,
  })
})

test('the system sheet owns the clipping of its unstyled content', async () => {
  const { Sheet: StyledSheet } = await import('thestralui')
  await mount(
    <StyledSheet native modal defaultOpen snapPoints={[100, 50]} defaultPosition={1}>
      <StyledSheet.Container testID="body">
        <StyledSheet.Background />
        <View />
      </StyledSheet.Container>
    </StyledSheet>
  )
  const presenter = tree!.root.findByType('PresentationContentView' as never)
  expect(presenter.props).toMatchObject({ kind: 'sheet', open: true, position: 1 })
  const body = style('body')
  expect(body.overflow).not.toBe('hidden')
  expect(body.borderTopLeftRadius).toBeUndefined()
  expect(body.borderTopRightRadius).toBeUndefined()
})

test.each([false, true])(
  'sheet containers keep explicit and extended styles (native %s)',
  async (native) => {
    const { Sheet: StyledSheet } = await import('thestralui')
    const CustomBody = styled(StyledSheet.Container, {
      borderTopLeftRadius: 23,
      borderTopRightRadius: 21,
      overflow: 'visible',
    })
    await mount(
      <StyledSheet native={native} modal={native} open>
        <CustomBody testID="body">
          <View />
        </CustomBody>
      </StyledSheet>
    )
    expect(style('body')).toMatchObject({
      borderTopLeftRadius: 23,
      borderTopRightRadius: 21,
      overflow: 'visible',
    })
    await mount(
      <StyledSheet native={native} modal={native} open>
        <StyledSheet.Container
          testID="body"
          borderTopLeftRadius="6"
          borderTopRightRadius="6"
          overflow="hidden"
        >
          <View />
        </StyledSheet.Container>
      </StyledSheet>
    )
    expect(style('body')).toMatchObject({
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      overflow: 'hidden',
    })
  }
)

test('a partial detent bounds the accessible body and restores the full frame on expansion', async () => {
  const scene = (position: number) => (
    <Sheet open modal={false} snapPoints={[80, 30]} position={position}>
      <Sheet.Container testID="body">
        <Sheet.ScrollView testID="scroll">
          <View accessibilityRole="button" accessibilityLabel="End" />
        </Sheet.ScrollView>
      </Sheet.Container>
    </Sheet>
  )
  await mount(scene(1))
  await act(async () => {
    for (const node of tree!.root.findAll(
      (n) => typeof n.type === 'string' && typeof n.props.onLayout === 'function'
    )) {
      node.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 640 } },
      })
    }
  })
  expect(style('body').maxHeight).toBe(240)
  expect(hostBody().props.removeClippedSubviews).toBe(true)
  await mount(scene(0))
  expect(style('body').maxHeight).toBe('100%')
  expect(hostBody().props.removeClippedSubviews).not.toBe(true)
  function hostBody() {
    return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === 'body')
  }
})
