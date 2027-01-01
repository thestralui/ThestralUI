import { arrow, computePosition, type ComputePositionConfig } from '@floating-ui/core'
import { detectOverflow } from '../../packages/thestralui/src/setup/positioning/index'
import { getSafeArea } from 'thestralui/native'
import type { Middleware } from '../../packages/thestralui/src/setup/positioning/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  getNativeCapabilities,
  ThestralUIProvider,
  View,
} from 'thestralui/styling'
import { createBaseMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import {
  FloatingOverrideContext,
  type UseFloatingProps,
} from '../../packages/thestralui/src/setup/positioning/index'
import {
  Portal,
  PortalProvider,
  Popper,
  PopperContent,
  setupPopper,
  type PopperProps,
} from 'thestralui/unstyled'
import { useDirection } from 'thestralui/hooks'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const keyboard = vi.hoisted(() => ({
  current: undefined as { screenY: number } | undefined,
}))
const device = vi.hoisted(() => ({ isRTL: false }))
const windowMode = vi.hoisted(() => ({
  os: process.env.TEST_NATIVE_PLATFORM ?? 'ios',
  isEdgeToEdge: false,
  currentHeight: 0,
}))
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return {
    ...native,
    Platform: {
      ...native.Platform,
      get OS() {
        return windowMode.os
      },
    },
    I18nManager: device,
    DeviceInfo: { getConstants: () => windowMode },
    StatusBar: windowMode,
    Keyboard: { ...native.Keyboard, metrics: () => keyboard.current },
  }
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
let options: UseFloatingProps
const update = vi.fn()
const elements = {
  reference: { measureInWindow: (read: (x: number, y: number) => void) => read(12, 30) },
  floating: {
    parentElement: {
      measureInWindow: (read: (x: number, y: number, w: number, h: number) => void) =>
        read(34, 51, 240, 300),
    },
  },
}
const refs = { floating: { current: null }, setFloating: vi.fn() }
function Read() {
  return <View testID="reader" accessibilityLabel={useDirection()} />
}
async function mountPanel(panel: React.ReactNode, host?: object) {
  const scene = (
    <ThestralUIProvider config={config}>
      <FloatingOverrideContext.Provider
        value={(next) => {
          options = next!
          return { x: 0, y: 0, elements, refs, update, middlewareData: {} } as never
        }}
      >
        <Read />
        {panel}
      </FloatingOverrideContext.Provider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else tree = create(scene, { createNodeMock: () => host ?? null })
  })
}
function show(props: PopperProps = {}) {
  return mountPanel(
    <Popper open placement="bottom-start" stayInFrame {...props}>
      <PopperContent testID="bubble" />
    </Popper>
  )
}
function frame() {
  let host = tree!.root.find(
    (n) => typeof n.type === 'string' && n.props.testID === 'bubble'
  ).parent
  while (host && typeof host.type !== 'string') host = host.parent
  return host!.props
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  keyboard.current = undefined
  device.isRTL = false
  windowMode.os = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  windowMode.isEdgeToEdge = false
  windowMode.currentHeight = 0
  safe.set(original)
  setupPopper()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
test('app RTL applies to grouped controls, logical floating placement and the physical position frame', async () => {
  device.isRTL = true
  await show()
  expect(tree!.root.findByProps({ testID: 'reader' }).props.accessibilityLabel).toBe(
    'rtl'
  )
  expect(options.placement).toBe('bottom-end')
  expect(Object.assign({}, ...[frame().style].flat(Infinity)).direction).toBe('ltr')
  await show({ disableRTL: true })
  expect(options.placement).toBe('bottom-start')
  setupPopper({ disableRTL: true })
  await show()
  expect(options.placement).toBe('bottom-start')
})
test('an unmeasured floating subtree cannot receive reader focus', async () => {
  await show()
  expect(frame()['aria-hidden'] ?? frame().accessibilityElementsHidden).toBe(true)
  expect(
    frame().pointerEvents ??
      Object.assign({}, ...[frame().style].flat(Infinity)).pointerEvents
  ).toBe('none')
})

const safe = getSafeArea(),
  original = { ...safe.state }
function middleware(name: string) {
  return (options.middleware as Middleware[]).find((m) => m.name === name)!
}
test('shift clips to the current safe area on every screen edge', async () => {
  const insets = { left: 12, right: 16, top: 48, bottom: 30 }
  safe.set({
    enabled: true,
    initialMetrics: { insets, frame: { x: 0, y: 0, width: 400, height: 800 } },
  })
  await show()
  const state = {
    x: 0,
    y: 0,
    initialPlacement: 'bottom',
    placement: 'bottom',
    strategy: 'absolute',
    middlewareData: {},
    elements,
    rects: {
      reference: { x: 0, y: 0, width: 70, height: 40 },
      floating: { x: 0, y: 0, width: 60, height: 40 },
    },
    platform: {
      detectOverflow,
      getClippingRect: () => ({ x: 0, y: 0, width: 400, height: 800 }),
      isElement: () => true,
    },
  }
  expect(await middleware('shift').fn(state as never)).toMatchObject({ x: 22, y: 58 })
  expect(
    await middleware('shift').fn({ ...state, x: 399, y: 799 } as never)
  ).toMatchObject({ x: 314, y: 720 })
})
test('positions are localized to an inline native parent in window coordinates', async () => {
  await show()
  expect(
    await middleware('overlayPosition').fn({
      x: 96,
      y: 101,
      middlewareData: {},
      elements,
    } as never)
  ).toMatchObject({ x: 62, y: 50 })
  // A native dialog bounds the panel, but an inline panel still draws
  // in its immediate parent, which can be inset from the dialog body.
  expect(
    await middleware('overlayPosition').fn({
      x: 96,
      y: 101,
      middlewareData: { overlayFrame: { rect: { x: 8, y: 10 } } },
      elements,
    } as never)
  ).toMatchObject({ x: 62, y: 50 })
})
test('a drawn menu constrains its panel to the viewport by default', async () => {
  const { Menu } = createBaseMenu()
  await mountPanel(<Menu open />)
  const constrain = middleware('viewportBounds')
  expect(constrain).toBeDefined()
  const bounds = await constrain.fn({
    platform: { getClippingRect: () => ({ x: 0, y: 0, width: 320, height: 780 }) },
    middlewareData: {},
    elements,
  } as never)
  expect(bounds.data).toMatchObject({ maxWidth: 300 })
})

test('native resize constrains an oversized drawn surface to its available frame', async () => {
  await show({ resize: true })
  const bounds = await middleware('viewportBounds').fn({
    platform: { getClippingRect: () => ({ x: 0, y: 0, width: 330, height: 420 }) },
    middlewareData: {},
    elements,
  } as never)
  expect(bounds.data).toMatchObject({ maxWidth: 310, maxHeight: 400 })
})
test('while an anchor scrolls, floating content is repositioned and stops tracking on close', async () => {
  const frames: (() => void)[] = []
  vi.stubGlobal('requestAnimationFrame', (next: () => void) => frames.push(next))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  let y = 18
  vi.spyOn(elements.reference, 'measureInWindow').mockImplementation((read) =>
    read(12, y)
  )
  await show()
  const tick = async () => {
    const next = frames.splice(0)
    await act(async () => next.forEach((run) => run()))
  }
  await tick()
  update.mockClear()
  y = 32
  await tick()
  expect(update).toHaveBeenCalled()
  await show({ open: false })
  update.mockClear()
  y = 64
  await tick()
  expect(update).not.toHaveBeenCalled()
})

test('a floating panel can shift above a visible keyboard without double-resizing', async () => {
  keyboard.current = { screenY: 520 }
  await show({ resize: true })
  const state = {
    x: 20,
    y: 730,
    initialPlacement: 'bottom',
    placement: 'bottom',
    strategy: 'absolute',
    middlewareData: {},
    elements,
    rects: {
      reference: { x: 0, y: 0, width: 70, height: 40 },
      floating: { x: 0, y: 0, width: 60, height: 40 },
    },
    platform: {
      detectOverflow,
      getClippingRect: () => ({ x: 0, y: 0, width: 390, height: 840 }),
      isElement: () => true,
    },
  }
  expect(await middleware('shift').fn(state as never)).toMatchObject({ y: 470 })
  for (const height of [840, 520]) {
    const bounds = await middleware('viewportBounds').fn({
      platform: { getClippingRect: () => ({ x: 0, y: 0, width: 390, height }) },
      middlewareData: {},
      elements,
    } as never)
    expect(bounds.data).toMatchObject({ maxHeight: 500 })
  }
})

// Floating UI creates a middlewareData entry even when a middleware returns
// no data. Exercise the complete chain with a window and no dialog root.
async function position(
  floating: object = {},
  referenceY = 81,
  mode: 'native' | 'virtual' | 'arrow' = 'native'
) {
  const dimensions = { width: 60, height: 40 }
  const rect = { x: 96, y: referenceY, width: mode === 'arrow' ? 6 : 30, height: 20 }
  const reference =
    mode === 'virtual'
      ? { getBoundingClientRect: () => rect }
      : { ...elements.reference, measure: elements.reference.measureInWindow }
  const pointer = {}
  const chain = options.middleware as NonNullable<ComputePositionConfig['middleware']>
  return computePosition(reference, floating, {
    placement: options.placement,
    middleware: mode === 'arrow' ? [...chain, arrow({ element: pointer })] : chain,
    platform: {
      isElement: () => true,
      getClippingRect: () => ({ x: 0, y: 0, width: 330, height: 420 }),
      getElementRects: () => ({
        reference: rect,
        floating: { x: 0, y: 0, ...dimensions },
      }),
      getDimensions: (element) =>
        element === pointer ? { width: 14, height: 7 } : dimensions,
    },
  })
}

test('an ordinary window constrains a resized panel through the full positioning chain', async () => {
  await show({ resize: true })
  const result = await position()
  expect(result.middlewareData.viewportBounds).toEqual({ maxWidth: 310, maxHeight: 400 })
})

test('a portal positions a panel in the window even when Fabric reports its source parent', async () => {
  const { modules, platform } = getNativeCapabilities()
  const host = modules[platform === 'ios' ? 'ThestralPresentation' : 'ThestralMaterial']
  const previous = host.portalRelay
  host.portalRelay = true
  try {
    const panel = { ...elements.floating }
    await mountPanel(
      <PortalProvider>
        <Popper open placement="bottom-start">
          <Portal>
            <PopperContent testID="bubble" />
          </Portal>
        </Popper>
      </PortalProvider>,
      panel
    )
    expect(refs.setFloating).toHaveBeenCalledWith(panel)
    const { x, y } = await position(panel)
    expect([x, y]).toEqual([96, 101])
    expect(
      await middleware('overlayPosition').fn({
        x,
        y,
        middlewareData: { overlayFrame: { rect: { x: 8, y: 10 } } },
        elements: { ...elements, floating: panel },
      } as never)
    ).toMatchObject({ x: 88, y: 91 })

    // The native positioning engine adds the Android status bar height
    // to measureInWindow. Edge-to-edge Fabric already includes it.
    windowMode.os = 'android'
    windowMode.currentHeight = 24
    expect((await position(panel, 105)).y).toBe(125)
    windowMode.isEdgeToEdge = true
    expect((await position(panel, 105)).y).toBe(101)
    // Collision detection must also use the corrected coordinates.
    expect((await position(panel, 374)).y).toBe(370)
    const inline = await position(elements.floating, 105)
    expect([inline.x + 34, inline.y + 51]).toEqual([96, 101])
    // A virtual rectangle is already in window coordinates. The native
    // arrow retry keeps its corrected coordinates when aligning to a
    // trigger narrower than the arrow.
    const virtual = await position(panel, 81, 'virtual')
    const retry = await position(panel, 105, 'arrow')
    expect(retry.middlewareData.arrow?.alignmentOffset).toBe(-4)
    expect([virtual.y, retry.y]).toEqual([101, 101])
    windowMode.os = 'ios'
    expect((await position(panel, 105)).y).toBe(125)
  } finally {
    host.portalRelay = previous
  }
})

test('inline content lands at the anchor after window collision handling', async () => {
  await show()
  const { x, y } = await position(elements.floating)
  expect([x + 34, y + 51]).toEqual([96, 101])
})

test.each(['prop', 'setup'] as const)(
  'RTL placement responds to the %s opt-out in an ordinary window',
  async (mode) => {
    device.isRTL = true
    setupPopper({ disableRTL: false })
    try {
      await show()
      const aligned = await position()
      if (mode === 'setup') setupPopper({ disableRTL: true })
      await show(mode === 'prop' ? { disableRTL: true } : {})
      const physical = await position()
      expect([aligned.x, physical.x]).toEqual([66, 96])
    } finally {
      setupPopper({ disableRTL: false })
    }
  }
)
