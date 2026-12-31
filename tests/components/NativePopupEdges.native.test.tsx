import { installTestPortal } from './nativePortalFixture'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import {
  detectOverflow,
  FloatingOverrideContext,
  type Middleware,
  type UseFloatingProps,
} from '../../packages/thestralui/src/setup/positioning/index'
import { getPortal } from 'thestralui/native'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { Popper, PopperContent } from 'thestralui/unstyled'
import { PortalProvider } from 'thestralui/unstyled'
import { DirectionProvider } from 'thestralui/hooks'
import { type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const originalPortal = { ...getPortal().state }
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
const update = vi.fn()
const elements = { floating: {}, reference: {} }
let opts: UseFloatingProps
const floating = {
  x: 310,
  y: 100,
  elements,
  update,
  refs: {
    floating: { current: null },
    reference: { current: null },
    setReference: vi.fn(),
    setFloating: vi.fn(),
  },
  middlewareData: { checkFloating: { hasFloating: true } },
}
async function mount(content: ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <PortalProvider>
          <DirectionProvider dir="rtl">
            <FloatingOverrideContext.Provider
              value={(options) => {
                opts = options!
                return floating as never
              }}
            >
              {content}
            </FloatingOverrideContext.Provider>
          </DirectionProvider>
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  update.mockClear()
  getPortal().set(originalPortal)
  vi.unstubAllGlobals()
})
async function placed(x: number, y: number, width: number) {
  const shift = (opts.middleware as Middleware[]).find((m) => m.name === 'shift')
  if (!shift) return { x, y }
  const shifted = await shift.fn({
    x,
    y,
    strategy: 'absolute',
    initialPlacement: opts.placement,
    placement: opts.placement,
    middlewareData: {},
    elements,
    rects: {
      reference: { x: 300, y: 80, width: 20, height: 20 },
      floating: { x: 0, y: 0, width, height: 60 },
    },
    platform: {
      detectOverflow,
      isElement: () => true,
      getClippingRect: () => ({ x: 0, y: 0, width: 320, height: 480 }),
    },
  } as never)
  return { x: shifted.x ?? x, y: shifted.y ?? y }
}
test('an edge popper stays on screen on both axes unless collision handling is explicitly disabled', async () => {
  await mount(
    <Popper open placement="right">
      <PopperContent />
    </Popper>
  )
  const position = await placed(320, 60, 140)
  expect(position.x + 140).toBeLessThanOrEqual(320)
  expect(await placed(100, 60, 140)).toEqual({ x: 100, y: 60 })
  await act(async () => tree?.unmount())
  await mount(
    <Popper open placement="top" stayInFrame={false}>
      <PopperContent />
    </Popper>
  )
  expect(await placed(70, -50, 100)).toEqual({ x: 70, y: -50 })
})
test('lazy popover layout recomputes the native position after its content grows', async () => {
  installTestPortal({
    PortalHost: () => null,
    Portal: ({ children }: { children: ReactNode }) => children,
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  await mount(
    <Popover open placement="bottom">
      <Popover.Trigger>
        <View width={80} />
      </Popover.Trigger>
      <Popover.Content testID="lazy" lazyMount>
        <View width={104} />
      </Popover.Content>
    </Popover>
  )
  const inner = tree!.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'lazy'
  )
  let frame = inner.parent
  while (frame && typeof frame.type !== 'string') frame = frame.parent
  const layout = (width: number) =>
    frame?.props.onLayout?.({
      nativeEvent: { layout: { x: 0, y: 0, width, height: 60 } },
    })
  await act(async () => layout(0))
  update.mockClear()
  await act(async () => layout(104))
  expect(update).toHaveBeenCalledOnce()
  const corrected = await placed(310 - 52, 100, 104)
  expect(corrected.x + 104).toBeLessThanOrEqual(320)
  await act(async () => layout(104))
  expect(update).toHaveBeenCalledOnce()
})
