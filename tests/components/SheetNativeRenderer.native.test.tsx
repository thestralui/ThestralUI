import * as systemPresentation from '@thestralui/ui/components/overlays/presentation/system-presentation'
import { Adapt, AdaptParent } from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { useLayoutEffect, useEffect } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/sheet.parts'
import { useSheetContext } from '@thestralui/ui/components/overlays/sheet/sheet-context'
import {
  getNativeSheet,
  setupNativeSheet,
} from '@thestralui/ui/components/overlays/sheet/native-sheet.native'
import type {
  NativeSheetRendererProps,
  SheetProps,
} from '@thestralui/ui/components/overlays/sheet/sheet.types'

vi.mock('react-native', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-native')>()
  return { ...actual, Platform: { ...actual.Platform, OS: 'ios' } }
})

vi.mock(
  '@thestralui/ui/components/overlays/sheet/native-sheet',
  () => import('@thestralui/ui/components/overlays/sheet/native-sheet.native')
)

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const rendered: TestRenderer.ReactTestRenderer[] = []

afterEach(async () => {
  await act(async () => {
    for (const tree of rendered.splice(0)) tree.unmount()
  })
})

test('an unregistered native sheet reports its missing module before presenting anything', () => {
  const available = vi
    .spyOn(systemPresentation, 'hasSystemPresentation')
    .mockReturnValue(false)
  try {
    expect(() => getNativeSheet('ios')).toThrow(/Sheet on ios.*ThestralPresentation/)
  } finally {
    available.mockRestore()
  }
})

test('the default iOS renderer mounts UIKit with only its content and native handle', async () => {
  let context: ReturnType<typeof useSheetContext>
  function Content() {
    const observedContext = useSheetContext()
    useLayoutEffect(() => {
      context = observedContext
    })
    return <View testID="native-sheet-content" />
  }
  await act(async () => {
    rendered.push(
      TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Sheet native defaultOpen>
            <Sheet.Handle />
            <Sheet.Container>
              <Content />
            </Sheet.Container>
          </Sheet>
        </ThestralUIProvider>
      )
    )
  })
  expect(context!.open).toBe(true)
  expect(context!.onlyShowContainer).toBe(true)
  const host = rendered[0].root.findByType('PresentationContentView' as never)
  expect(host.props).toMatchObject({ kind: 'sheet', open: true, showsGrabber: true })
  expect(
    host
      .findAllByProps({ testID: 'native-sheet-content' })
      .filter((node) => typeof node.type === 'string')
  ).toHaveLength(1)
})

test('a UIKit handoff survives deferred fit measurement and skips only that opening', async () => {
  const scene = (active: boolean, open = true) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <AdaptParent scope="UIKitHandoff" open={open}>
        <Adapt when={active}>
          <Sheet native snapPointsMode="fit">
            <Sheet.Container testID="handoff-fit" />
          </Sheet>
        </Adapt>
      </AdaptParent>
    </ThestralUIProvider>
  )
  await act(async () => {
    rendered.push(TestRenderer.create(scene(true), { createNodeMock: () => ({}) }))
  })
  const tree = rendered[0]
  const host = () => tree.root.findByType('PresentationContentView' as never)
  const measure = () =>
    act(async () => {
      const frame = host()
        .findAllByProps({ testID: 'handoff-fit' })
        .find((node) => typeof node.type === 'string')!
      frame.props.onLayout({ nativeEvent: { layout: { width: 320, height: 160 } } })
    })
  const removed = () =>
    act(async () => host().props.onRemoved({ nativeEvent: { interactive: false } }))

  await measure()
  expect(host().props).toMatchObject({ open: true, skipNextAnimation: false })
  await act(async () => tree.update(scene(false)))
  expect(host().props.open).toBe(false)
  await removed()
  expect(tree.root.findAllByType('PresentationContentView' as never)).toHaveLength(0)
  await act(async () => tree.update(scene(true)))
  expect(host().props).toMatchObject({ open: false, skipNextAnimation: false })
  await measure()
  expect(host().props).toMatchObject({ open: true, skipNextAnimation: true })
  await act(async () => tree.update(scene(true, false)))
  await removed()
  await act(async () => tree.update(scene(true)))
  expect(host().props).toMatchObject({ open: true, skipNextAnimation: false })
})

test.each([213, 0])(
  'a fitted UIKit sheet measures its mounted container before presenting at height %i',
  async (height) => {
    await act(async () => {
      rendered.push(
        TestRenderer.create(
          <ThestralUIProvider config={config} defaultTheme="light">
            <Sheet native defaultOpen snapPointsMode="fit">
              <Sheet.Container testID="fit-frame">
                <View testID="fit-content" />
              </Sheet.Container>
            </Sheet>
          </ThestralUIProvider>,
          { createNodeMock: () => ({}) }
        )
      )
    })
    const host = rendered[0].root.findByType('PresentationContentView' as never)
    const frame = host
      .findAllByProps({ testID: 'fit-frame' })
      .find((node) => typeof node.type === 'string')!
    expect(host.props.open).toBe(false)
    await act(async () => {
      frame.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 320, height } },
      })
    })
    expect(host.props).toMatchObject({ open: true, fitHeight: height })
    await act(async () => {
      frame.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 240 } },
      })
    })
    expect(host.props).toMatchObject({ open: true, fitHeight: 240 })
  }
)

test('closing before fit layout cannot present a sheet from a late measurement', async () => {
  const element = (open: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Sheet native open={open} snapPointsMode="fit">
        <Sheet.Container testID="pending-fit" />
      </Sheet>
    </ThestralUIProvider>
  )
  await act(async () => {
    rendered.push(TestRenderer.create(element(true), { createNodeMock: () => ({}) }))
  })
  const host = rendered[0].root.findByType('PresentationContentView' as never)
  const frame = host
    .findAllByProps({ testID: 'pending-fit' })
    .find((node) => typeof node.type === 'string')!
  expect(host.props.open).toBe(false)
  await act(async () => rendered[0].update(element(false)))
  await act(async () => {
    frame.props.onLayout({
      nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 180 } },
    })
  })
  expect(host.props).toMatchObject({ open: false, fitHeight: 180 })
  await act(async () => rendered[0].update(element(true)))
  expect(host.props).toMatchObject({ open: true, fitHeight: 180 })
})

test('a fitted sheet without a container does not wait for a layout callback', async () => {
  await act(async () => {
    rendered.push(
      TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Sheet native defaultOpen snapPointsMode="fit">
            {null}
          </Sheet>
        </ThestralUIProvider>
      )
    )
  })
  const host = rendered[0].root.findByType('PresentationContentView' as never)
  expect(host.props.open).toBe(true)
})

test('UIKit fits direct content to its measured body without a Sheet.Container', async () => {
  await act(async () => {
    rendered.push(
      TestRenderer.create(
        <ThestralUIProvider config={config}>
          <Sheet native defaultOpen snapPointsMode="fit">
            <View height={155} />
          </Sheet>
        </ThestralUIProvider>
      )
    )
  })
  const host = rendered[0].root.findByType('PresentationContentView' as never)
  const viewport = host.find(
    (node) =>
      typeof node.type === 'string' &&
      typeof node.props.onContentSizeChange === 'function'
  )
  await act(async () => viewport.props.onContentSizeChange(300, 155))
  expect(host.props).toMatchObject({ open: true, fitHeight: 155 })
})

test('a canceled fit presentation unmounts hidden content and measures the next mount', async () => {
  const element = (open: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Sheet native open={open} snapPointsMode="fit" unmountChildrenWhenHidden>
        <Sheet.Container testID="remounted-fit" />
      </Sheet>
    </ThestralUIProvider>
  )
  await act(async () => {
    rendered.push(TestRenderer.create(element(true), { createNodeMock: () => ({}) }))
  })
  const host = rendered[0].root.findByType('PresentationContentView' as never)
  const frame = () =>
    host
      .findAllByProps({ testID: 'remounted-fit' })
      .find((node) => typeof node.type === 'string')
  expect(frame()).toBeDefined()
  expect(host.props.open).toBe(false)
  await act(async () => rendered[0].update(element(false)))
  expect(frame()).toBeUndefined()
  await act(async () => rendered[0].update(element(true)))
  expect(host.props.open).toBe(false)
  await act(async () => {
    frame()!.props.onLayout({
      nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 200 } },
    })
  })
  expect(host.props).toMatchObject({ open: true, fitHeight: 200 })
  await act(async () => rendered[0].update(element(false)))
  await act(async () => host.props.onRemoved({ nativeEvent: { interactive: false } }))
  expect(frame()).toBeUndefined()
  await act(async () => rendered[0].update(element(true)))
  expect(frame()).toBeDefined()
  expect(host.props.open).toBe(false)
})

test.each([
  { disableDrag: true },
  { dismissOnSnapToBottom: false },
  { disableDrag: true, dismissOnOverlayPress: false },
])(
  'overlay taps are independent of native sheet drag settings %j',
  async (props: SheetProps) => {
    const changed = vi.fn()
    await act(async () => {
      rendered.push(
        TestRenderer.create(
          <ThestralUIProvider config={config} defaultTheme="light">
            <Sheet native defaultOpen onOpenChange={changed} {...props}>
              <Sheet.Container>
                <View />
              </Sheet.Container>
            </Sheet>
          </ThestralUIProvider>
        )
      )
    })
    const host = rendered[0].root.findByType('PresentationContentView' as never)
    const acceptsTap = props.dismissOnOverlayPress !== false
    expect(host.props).toMatchObject({
      open: true,
      dismissible: false,
      dismissOnOverlayPress: acceptsTap,
    })
    await act(async () => host.props.onRemoved({ nativeEvent: { interactive: true } }))
    if (acceptsTap) expect(changed).toHaveBeenCalledExactlyOnceWith(false)
    else expect(changed).not.toHaveBeenCalled()
    expect(host.props.open).toBe(!acceptsTap)
  }
)

async function mountSheet(props: SheetProps) {
  let current: NativeSheetRendererProps
  const mounted = vi.fn()
  const unmounted = vi.fn()
  let measuredHeight = 0
  function Content() {
    const observedMeasuredHeight = useSheetContext().frameSize
    useLayoutEffect(() => {
      measuredHeight = observedMeasuredHeight
    })
    useEffect(() => {
      mounted()
      return () => unmounted()
    }, [])
    return <View testID="sheet-content" />
  }
  function Renderer(props: NativeSheetRendererProps) {
    const { ref, children } = props
    useLayoutEffect(() => {
      current = props
    })
    return (
      <View ref={ref} testID="native-sheet-host">
        {children}
      </View>
    )
  }
  setupNativeSheet('ios', Renderer)
  const Implementation = getNativeSheet('ios')!
  const element = (next: SheetProps) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Implementation {...next}>
        <Sheet.Handle />
        <Sheet.Overlay />
        <Sheet.Container testID="native-sheet-container">
          <Sheet.Background backgroundColor="red" testID="fallback-sheet-paint" />
          <Sheet.ScrollView>
            <Content />
          </Sheet.ScrollView>
        </Sheet.Container>
      </Implementation>
    </ThestralUIProvider>
  )
  let tree: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(element(props))
  })
  rendered.push(tree!)
  return {
    tree: tree!,
    mounted,
    unmounted,
    renderer: () => current!,
    measuredHeight: () => measuredHeight,
    async update(next: SheetProps) {
      await act(async () => {
        tree.update(element(next))
      })
    },
  }
}

test('a tall native detent keeps custom content visible over the system surface', async () => {
  const fixture = await mountSheet({
    defaultOpen: true,
    defaultPosition: 1,
    snapPoints: [100, 88],
  })
  expect(fixture.renderer().position).toBe(1)
  expect(fixture.renderer().snapPoints[1]).toEqual({ type: 'percent', value: 88 })
  for (const position of [1, 0, 1]) {
    await act(async () => fixture.renderer().onPositionChange(position))
    expect(fixture.renderer().position).toBe(position)
    const hosts = fixture.tree.root.findAll((node) => typeof node.type === 'string')
    expect(hosts.some((node) => node.props.testID === 'fallback-sheet-paint')).toBe(false)
    expect(hosts.filter((node) => node.props.testID === 'sheet-content')).toHaveLength(1)
  }
  expect(fixture.mounted).toHaveBeenCalledTimes(1)
})

test.each([
  [
    'percent',
    [80, 40],
    [
      { type: 'percent', value: 80 },
      { type: 'percent', value: 40 },
    ],
  ],
  [
    'constant',
    [300, 120],
    [
      { type: 'height', value: 300 },
      { type: 'height', value: 120 },
    ],
  ],
  ['fit', ['fit'], [{ type: 'fit' }]],
  [
    'mixed',
    ['fit', '25%', 120],
    [{ type: 'fit' }, { type: 'percent', value: 25 }, { type: 'height', value: 120 }],
  ],
] as const)(
  'native renderer normalizes %s detents and mounts one content tree',
  async (mode, points, expected) => {
    const fixture = await mountSheet({
      open: true,
      snapPointsMode: mode,
      snapPoints: [...points],
      dismissOnSnapToBottom: true,
    })
    expect(fixture.renderer().snapPoints).toEqual(expected)
    expect(fixture.renderer().position).toBe(0)
    expect(fixture.mounted).toHaveBeenCalledTimes(1)
    const container = fixture.tree.root
      .findAllByProps({ testID: 'native-sheet-container' })
      .find((node) => typeof node.type === 'string')!
    expect(container.props.style.maxHeight).toBe(points[0] === 'fit' ? undefined : '100%')
    await act(async () => {
      container.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 321 } },
      })
    })
    expect(fixture.measuredHeight()).toBe(321)
    expect(
      fixture.tree.root
        .findAllByProps({ testID: 'sheet-content' })
        .filter((node) => typeof node.type === 'string')
    ).toHaveLength(1)
  }
)

test('an authored handle requests a native grabber unless explicitly hidden', async () => {
  const fixture = await mountSheet({
    open: true,
    snapPointsMode: 'fit',
    snapPoints: ['fit'],
  })
  expect(fixture.renderer().showsGrabber).toBe(true)
  await fixture.update({
    open: true,
    showsGrabber: false,
    snapPointsMode: 'fit',
    snapPoints: ['fit'],
  })
  expect(fixture.renderer().showsGrabber).toBe(false)
})

test('invalid detents warn and normalize before reaching the platform sheet', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    const fixture = await mountSheet({
      open: true,
      snapPointsMode: 'percent',
      snapPoints: [120, -2, 0, 40],
      position: 9,
    })
    expect(fixture.renderer().snapPoints).toEqual([
      { type: 'percent', value: 100 },
      { type: 'percent', value: 40 },
    ])
    expect(fixture.renderer().position).toBe(1)
    expect(warn).toHaveBeenCalledWith('Sheet ignored invalid native snap points.')
  } finally {
    warn.mockRestore()
  }
})

test('native requests retain controlled values and hidden content waits for physical dismissal', async () => {
  const onOpenChange = vi.fn()
  const onPositionChange = vi.fn()
  const props: SheetProps = {
    open: true,
    position: 0,
    snapPoints: [80, 40],
    onOpenChange,
    onPositionChange,
    unmountChildrenWhenHidden: true,
  }
  const fixture = await mountSheet(props)
  await act(async () => {
    fixture.renderer().onOpenChange(false)
    fixture.renderer().onPositionChange(1)
  })
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
  expect(onPositionChange).toHaveBeenCalledExactlyOnceWith(1)
  expect(fixture.renderer().open).toBe(true)
  expect(fixture.renderer().position).toBe(0)
  await act(async () => {
    fixture.renderer().onDismiss()
  })
  expect(fixture.unmounted).not.toHaveBeenCalled()
  await fixture.update({ ...props, open: false })
  expect(fixture.renderer().open).toBe(false)
  expect(fixture.unmounted).not.toHaveBeenCalled()
  await act(async () => {
    fixture.renderer().onDismiss()
  })
  expect(fixture.unmounted).toHaveBeenCalledTimes(1)
  await fixture.update(props)
  expect(fixture.mounted).toHaveBeenCalledTimes(2)
  const dismiss = fixture.renderer().onDismiss
  await fixture.update({ ...props, open: false })
  await fixture.update(props)
  await act(async () => {
    dismiss()
  })
  expect(fixture.renderer().open).toBe(true)
  expect(fixture.unmounted).toHaveBeenCalledTimes(1)
})

test('native renderer owns uncontrolled requests without mounting duplicate content', async () => {
  const fixture = await mountSheet({
    defaultOpen: true,
    snapPoints: [80, 40],
    dismissOnSnapToBottom: true,
  })
  await act(async () => {
    fixture.renderer().onPositionChange(1)
  })
  expect(fixture.renderer().position).toBe(1)
  await act(async () => {
    fixture.renderer().onPositionChange(2)
  })
  expect(fixture.renderer().open).toBe(false)
  await act(async () => {
    fixture.renderer().onOpenChange(true)
  })
  expect(fixture.renderer().open).toBe(true)
  expect(fixture.mounted).toHaveBeenCalledTimes(1)
})
