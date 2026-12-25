import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { FloatingOverrideContext, type UseFloatingProps } from '@thestralui/floating'
import { Popper, PopperContent, setupPopper, type PopperProps } from '@thestralui/popper'
import { useDirection } from '@thestralui/use-direction'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const device = vi.hoisted(() => ({ isRTL: false }))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  I18nManager: device,
}))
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
let direction: string
function Read() {
  direction = useDirection()
  return null
}
async function show(props: PopperProps = {}) {
  const scene = (
    <ThestralUIProvider config={config}>
      <FloatingOverrideContext.Provider
        value={(next) => {
          options = next!
          return { x: 0, y: 0, elements, refs, update, middlewareData: {} } as never
        }}
      >
        <Read />
        <Popper open placement="bottom-start" stayInFrame {...props}>
          <PopperContent testID="bubble" />
        </Popper>
      </FloatingOverrideContext.Provider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(scene)
    else tree = create(scene)
  })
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
  device.isRTL = false
  setupPopper()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
test('app RTL applies to grouped controls, logical floating placement and the physical position frame', async () => {
  device.isRTL = true
  await show()
  expect(direction).toBe('rtl')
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
