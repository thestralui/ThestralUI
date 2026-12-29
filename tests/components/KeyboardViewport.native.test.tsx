import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { getNativeCapabilities } from 'thestralui/styling'
import { getSafeArea } from 'thestralui/native'
import { PortalProvider } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { KeyboardAvoidingView as Form } from '@thestralui/ui/components/overlays/sheet/keyboard'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import { Keyboard, type KeyboardEventName } from 'react-native'
import { afterEach, expect, test, vi } from 'vitest'
import { createRef } from 'react'

const platform = vi.hoisted(() => ({ os: 'ios', edgeToEdge: true }))
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return {
    ...native,
    findNodeHandle: () => 42,
    Animated: { ...native.Animated, View: 'AnimatedView' },
    Platform: {
      ...native.Platform,
      get OS() {
        return platform.os
      },
    },
    Dimensions: {
      ...native.Dimensions,
      get: () => ({ width: 400, height: 800, scale: 1, fontScale: 1 }),
    },
    DeviceInfo: { getConstants: () => ({ isEdgeToEdge: platform.edgeToEdge }) },
    StatusBar: { currentHeight: 24 },
    Keyboard: {
      ...native.Keyboard,
      metrics: vi.fn(),
      addListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    StyleSheet: {
      ...native.StyleSheet,
      flatten: (style: unknown) => Object.assign({}, ...[style].flat(Infinity)),
    },
  }
})
const config = createThestralUI(defaultConfig)
const safe = getSafeArea()
const initial = { ...safe.state }
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  safe.set(initial)
  platform.os = 'ios'
  platform.edgeToEdge = true
})
function safeArea(bottom: number) {
  const insets = { top: 0, bottom, left: 0, right: 0 }
  const frame = { x: 0, y: 0, width: 400, height: 800 }
  safe.set({
    enabled: true,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    initialMetrics: { insets, frame },
  })
}
function show(screenY: number) {
  const name: KeyboardEventName =
    platform.os === 'android' ? 'keyboardDidShow' : 'keyboardWillShow'
  emitKeyboard(name, screenY)
}
function emitKeyboard(name: KeyboardEventName, screenY: number) {
  act(() => {
    for (const [key, fn] of vi.mocked(Keyboard.addListener).mock.calls) {
      if (key === name)
        fn({
          duration: 0,
          easing: 'keyboard',
          endCoordinates: { screenX: 0, screenY, width: 400, height: 800 - screenY },
        })
    }
  })
}
function mount(
  props: Record<string, unknown> = {},
  child = <View testID="action" />,
  height = 800
) {
  const outer = vi.fn(),
    inner = vi.fn()
  const ref = createRef<React.ComponentRef<typeof Form>>()
  const scene = render(
    <ThestralUIProvider config={config}>
      <Form ref={ref} testID="form" {...props}>
        {child}
      </Form>
    </ThestralUIProvider>,
    {
      createNodeMock: (el) => ({
        setNativeProps:
          (el.props as { testID?: string }).testID === 'form' ? outer : inner,
        measureInWindow: (done: (x: number, y: number, w: number, h: number) => void) =>
          done(0, 0, 400, height),
      }),
    }
  )
  const frame = scene.getByTestId('form')
  let content = scene.getByTestId('action').parent
  while (content && typeof content.type !== 'string') content = content.parent
  const flat = (style: unknown) => Object.assign({}, ...[style].flat(Infinity))
  return {
    frame,
    content: content!,
    outer,
    inner,
    ref,
    style: () => flat(content!.props.style),
    layout: (localHeight: number) =>
      fireEvent(frame, 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 400, height: localHeight } },
      }),
    frameStyle: () => flat(frame.props.style),
  }
}

test('a fitted sheet freezes its full frame and leaves the scroll viewport inside the safe area', () => {
  safeArea(34)
  const scene = render(
    <ThestralUIProvider config={config}>
      <PortalProvider shouldAddRootHost>
        <Sheet modal open moveOnKeyboardChange snapPointsMode="fit">
          <Sheet.Container testID="fitted-frame">
            <Sheet.ScrollView testID="fitted-scroll">
              <View height={671} />
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </PortalProvider>
    </ThestralUIProvider>
  )
  const style = (props: Record<string, unknown>) =>
    Object.assign({}, ...[props.style].flat(Infinity))
  const container = scene.getByTestId('fitted-frame')
  expect(style(container.props).paddingBottom).toBe(34)
  let surface = container.parent
  while (surface && style(surface.props).position !== 'absolute') surface = surface.parent
  if (!surface) throw new Error('Missing fitted sheet surface')
  const layout = (height: number) => ({
    nativeEvent: { layout: { x: 0, y: 0, width: 400, height } },
  })
  fireEvent(surface, 'layout', layout(705))
  const scroll = scene.getByTestId('fitted-scroll')
  fireEvent(scroll, 'layout', layout(671))
  show(500)
  expect(style(surface.props).height).toBe(705)
  expect(style(scroll.props).height).toBeUndefined()
  expect(style(scroll.props).flexShrink).toBe(1)
  emitKeyboard('keyboardWillHide', 800)
  expect(style(surface.props).height).toBeUndefined()
})

test('box-none permits a touch through the content wrapper', () => {
  const host = mount({ pointerEvents: 'box-none' })
  expect(host.content.props.pointerEvents ?? host.style().pointerEvents).toBe('box-none')
})
test('scaled window overlap is converted to local form units', () => {
  const host = mount({ transform: [{ scale: 2 }] })
  host.layout(400)
  show(500)
  expect(host.style().marginBottom).toBe(150)
})
test('conditional safe-area opt-out is resolved for the platform', () => {
  safeArea(30)
  const host = mount({ includeBottomSafeArea: { default: true, ios: false } })
  expect(host.style().marginBottom ?? 0).toBe(0)
})
test('the default safe-area setting stays a fallback when authored last', () => {
  safeArea(30)
  const host = mount({ includeBottomSafeArea: { ios: false, default: true } })
  expect(host.style().marginBottom ?? 0).toBe(0)
})
test('imperative content spacing updates reach the child container', () => {
  const host = mount()
  act(() => {
    const node = host.ref.current
    if (node && 'setNativeProps' in node)
      node.setNativeProps({ style: { rowGap: 12, opacity: 0.7 } })
  })
  expect(host.inner).toHaveBeenCalledWith({ style: { rowGap: 12 } })
  expect(host.outer).toHaveBeenCalledWith({ style: { opacity: 0.7 } })
})
test('a nested form leaves the overlap to its outer owner', () => {
  const host = mount(
    {},
    <Form testID="nested">
      <View testID="action" />
    </Form>
  )
  show(500)
  expect(host.style().marginBottom ?? 0).toBe(0)
})
test('the Android form host retains its hardware activation handler', () => {
  platform.os = 'android'
  const onClick = vi.fn()
  const host = mount({ onClick })
  host.frame.props.onClick({ nativeEvent: {} })
  expect(onClick).toHaveBeenCalledOnce()
})
test('a full-screen Android layout does not add a hidden status bar to the safe inset', () => {
  platform.os = 'android'
  platform.edgeToEdge = false
  safeArea(20)
  const host = mount()
  expect(host.style().marginBottom).toBe(20)
  show(500)
  expect(host.style().marginBottom).toBe(300)
})
test('a content-sized form measures the natural height of its children', () => {
  const host = mount({ flex: 0 })
  expect(host.style()).toMatchObject({ flexBasis: 'auto', flexShrink: 1, flexGrow: 1 })
})
test('collapsableChildren protects the immediate field hosts', () => {
  const host = mount({ collapsableChildren: false })
  expect(host.content.props.collapsableChildren).toBe(false)
})
test('display contents cannot remove the measurable frame', () => {
  const host = mount({ display: 'contents' })
  expect(host.frameStyle().display).not.toBe('contents')
})
test('animated spacing is connected to an animated content host', () => {
  const gap = { __getValue: () => 8, addListener: vi.fn(), removeListener: vi.fn() }
  const host = mount({ style: { rowGap: gap } })
  expect(host.content.type).toBe('AnimatedView')
})

test.each(['ios', 'android'])(
  '%s converts both coordinates and limits overlap to the keyboard window',
  async (os) => {
    platform.os = os
    const bridge = getNativeCapabilities().modules.ThestralBehaviours
    const activeKeyboardWindow = vi.fn(async () => 'scene-A')
    let window = { x: 0, y: 120, windowID: 'scene-A' }
    const keyboardWindow = vi.fn(async () => window)
    Object.assign(bridge, { activeKeyboardWindow, keyboardWindow })
    try {
      const host = mount({}, undefined, 460)
      await act(async () => show(500))
      expect(keyboardWindow).toHaveBeenCalledWith(42)
      expect(host.style().marginBottom).toBe(80)
      window = { ...window, windowID: 'scene-B' }
      await act(async () => show(400))
      expect(host.style().marginBottom).toBe(0)
      window = { ...window, windowID: 'scene-A', x: 420 }
      await act(async () => show(300))
      expect(host.style().marginBottom).toBe(0)
    } finally {
      delete bridge.keyboardWindow
      delete bridge.activeKeyboardWindow
    }
  }
)
