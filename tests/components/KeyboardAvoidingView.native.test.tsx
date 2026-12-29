import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { getSafeArea } from '@thestralui/native'
import { KeyboardAvoidingView as SheetKeyboardAvoidingView } from '@thestralui/sheet/keyboard-avoiding-view'
import { useKeyboardFrame } from '@thestralui/web/keyboard-frame'
import { useKeyboardVisible } from '@thestralui/use-keyboard-visible'
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
} from '@testing-library/react-native'
import { Keyboard, type KeyboardEventName } from 'react-native'
import { KeyboardAvoidingView } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

const platform = vi.hoisted(() => ({ os: 'ios', edgeToEdge: true }))
vi.mock('react-native', async (importOriginal) => {
  const native = await importOriginal<typeof import('react-native')>()
  return {
    ...native,
    Dimensions: {
      ...native.Dimensions,
      get: () => ({ width: 390, height: 800, scale: 1, fontScale: 1 }),
    },
    DeviceInfo: { getConstants: () => ({ isEdgeToEdge: platform.edgeToEdge }) },
    StatusBar: { currentHeight: 24 },
    StyleSheet: {
      ...native.StyleSheet,
      flatten: (style: unknown) => Object.assign({}, ...[style].flat(Infinity)),
    },
    Platform: {
      ...native.Platform,
      get OS() {
        return platform.os
      },
    },
    Keyboard: {
      ...native.Keyboard,
      metrics: vi.fn(),
      addListener: vi.fn(() => ({ remove: vi.fn() })),
      scheduleLayoutAnimation: vi.fn(),
    },
  }
})

const config = createThestralUI(defaultConfig)
const safeArea = getSafeArea()
const initialSafeArea = { ...safeArea.state }
const frame = { x: 0, y: 0, width: 390, height: 800 }

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.mocked(Keyboard.metrics).mockReturnValue(undefined)
  safeArea.set(initialSafeArea)
  platform.os = 'ios'
  platform.edgeToEdge = true
})

function coordinates(screenY: number) {
  return { screenX: 0, screenY, width: frame.width, height: frame.height - screenY }
}

function emit(
  name: KeyboardEventName,
  screenY: number,
  overrides: Partial<ReturnType<typeof coordinates>> = {}
) {
  act(() => {
    const endCoordinates = { ...coordinates(screenY), ...overrides }
    if (name === 'keyboardDidShow')
      vi.mocked(Keyboard.metrics).mockReturnValue(endCoordinates)
    if (name === 'keyboardDidHide') vi.mocked(Keyboard.metrics).mockReturnValue(undefined)
    for (const [eventName, listener] of vi.mocked(Keyboard.addListener).mock.calls) {
      if (eventName === name) {
        listener({
          duration: 0,
          easing: 'keyboard',
          endCoordinates,
        })
      }
    }
  })
}

function setSafeBottom(bottom: number) {
  const insets = { top: 0, left: 0, right: 0, bottom }
  safeArea.set({
    enabled: true,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    initialMetrics: { insets, frame },
  })
}

function renderForm(
  screenY: number,
  initialHeight: number,
  width = frame.width,
  pendingMeasurements?: (() => void)[],
  includeBottomSafeArea?: boolean
) {
  expect(SheetKeyboardAvoidingView).toBe(KeyboardAvoidingView)
  let height = initialHeight
  const handle = {
    measureInWindow(report: (x: number, y: number, width: number, h: number) => void) {
      const measuredHeight = height
      if (pendingMeasurements)
        pendingMeasurements.push(() => report(0, screenY, width, measuredHeight))
      else report(0, screenY, width, measuredHeight)
    },
  }
  const onLayout = vi.fn()
  const ref = vi.fn()
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <KeyboardAvoidingView
        includeBottomSafeArea={includeBottomSafeArea}
        ref={ref}
        testID="form"
        paddingBottom="$4"
        justifyContent="flex-end"
        onLayout={onLayout}
      >
        <View testID="action" />
      </KeyboardAvoidingView>
    </ThestralUIProvider>,
    {
      createNodeMock: (element) =>
        (element.props as { testID?: string }).testID === 'form' ? handle : {},
    }
  )
  const getHost = (id: string) =>
    tree.root.find((node) => typeof node.type === 'string' && node.props.testID === id)
  const host = getHost('form')
  const layout = (nextHeight: number) => {
    height = nextHeight
    fireEvent(host, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width, height } },
    })
  }
  layout(initialHeight)
  expect(ref).toHaveBeenCalledWith(handle)
  expect(onLayout).toHaveBeenCalledOnce()
  return {
    layout,
    unmount: tree.unmount,
    bottomInset() {
      const outerStyle = Object.assign({}, ...[host.props.style].flat(Infinity))
      expect(outerStyle.paddingBottom).toBe(16)
      let content = getHost('action').parent
      while (content && typeof content.type !== 'string') content = content.parent
      const contentStyle = Object.assign({}, ...[content?.props.style].flat(Infinity))
      expect(contentStyle.justifyContent).toBe('flex-end')
      return contentStyle.marginBottom ?? 0
    },
  }
}

test('useKeyboardVisible recognizes an already open keyboard on mount', () => {
  vi.mocked(Keyboard.metrics).mockReturnValue(coordinates(500))
  expect(renderHook(useKeyboardVisible).result.current).toBe(true)
})

test('an edge-to-edge form reserves only keyboard overlap when its footer handles the safe area', () => {
  setSafeBottom(34)
  const form = renderForm(0, 800, 390, undefined, false)
  expect(form.bottomInset()).toBe(0)
  emit('keyboardWillShow', 500)
  expect(form.bottomInset()).toBe(300)
  emit('keyboardWillHide', 800)
  expect(form.bottomInset()).toBe(0)
})

test('useKeyboardVisible follows completed show and hide events', () => {
  const hook = renderHook(useKeyboardVisible)
  emit('keyboardWillShow', 500)
  expect(hook.result.current).toBe(false)
  emit('keyboardDidShow', 500)
  expect(hook.result.current).toBe(true)
  emit('keyboardDidHide', 800)
  expect(hook.result.current).toBe(false)
})

test('iOS combines token padding with the larger of safe area and keyboard overlap', () => {
  setSafeBottom(34)
  const form = renderForm(100, 700, 240)
  expect(form.bottomInset()).toBe(34)

  act(() => setSafeBottom(20))
  expect(form.bottomInset()).toBe(20)
  emit('keyboardWillShow', 500)
  expect(form.bottomInset()).toBe(300)
  emit('keyboardWillChangeFrame', 440)
  expect(form.bottomInset()).toBe(360)
  emit('keyboardWillChangeFrame', 795)
  expect(form.bottomInset()).toBe(20)
  emit('keyboardWillChangeFrame', 500, { screenX: 250, width: 140, height: 180 })
  expect(form.bottomInset()).toBe(20)
  emit('keyboardWillHide', 800)
  expect(form.bottomInset()).toBe(20)

  form.unmount()
  for (const result of vi.mocked(Keyboard.addListener).mock.results) {
    expect(result.value.remove).toHaveBeenCalledOnce()
  }
})

test('a form mounted over an open keyboard measures its own overlap without a safe-area provider', () => {
  vi.mocked(Keyboard.metrics).mockReturnValue(coordinates(500))
  const form = renderForm(400, 200)
  expect(form.bottomInset()).toBe(100)
})

test('Android measures partial overlap and clears it when adjustResize shrinks the host', () => {
  platform.os = 'android'
  setSafeBottom(24)
  const form = renderForm(100, 625)
  expect(form.bottomInset()).toBe(0)

  emit('keyboardDidShow', 500)
  expect(form.bottomInset()).toBe(225)
  form.layout(400)
  expect(form.bottomInset()).toBe(0)
  emit('keyboardDidHide', 800)
  form.layout(625)
  expect(form.bottomInset()).toBe(0)
})

test('Android accounts for the status bar when the window is not edge to edge', () => {
  platform.os = 'android'
  platform.edgeToEdge = false
  const form = renderForm(0, 776)
  emit('keyboardDidShow', 500)
  expect(form.bottomInset()).toBe(300)
  form.layout(476)
  expect(form.bottomInset()).toBe(0)
})

test('a delayed measurement cannot restore the inset after dismissal', () => {
  const pending: (() => void)[] = []
  const form = renderForm(0, 800, 390, pending)
  act(() => pending.splice(0).forEach((measure) => measure()))
  emit('keyboardWillShow', 500)
  expect(pending).toHaveLength(1)
  emit('keyboardWillHide', 800)
  act(() => pending.reverse().forEach((measure) => measure()))
  expect(form.bottomInset()).toBe(0)
})

test('keyboard frames clear on offscreen movement and resubscribe when timing changes', () => {
  const hook = renderHook((before: boolean) => useKeyboardFrame(before), {
    initialProps: true,
  })
  emit('keyboardWillChangeFrame', 500)
  expect(hook.result.current?.screenY).toBe(500)
  emit('keyboardWillChangeFrame', 800, { height: 300 })
  expect(hook.result.current).toBeUndefined()
  const previous = [...vi.mocked(Keyboard.addListener).mock.results]
  hook.rerender(false)
  for (const result of previous) expect(result.value.remove).toHaveBeenCalledOnce()
  emit('keyboardWillShow', 500)
  expect(hook.result.current).toBeUndefined()
  emit('keyboardDidShow', 500)
  expect(hook.result.current?.screenY).toBe(500)
})

test('a floating keyboard above the action does not consume the clear footer', () => {
  const form = renderForm(100, 700)
  emit('keyboardWillShow', 220, { height: 140 })
  expect(form.bottomInset()).toBe(0)
  emit('keyboardWillChangeFrame', 680, { height: 140 })
  expect(form.bottomInset()).toBe(120)
})

test('a local safe-area provider wins over the last modal frame', () => {
  const insets = { top: 0, left: 0, right: 0, bottom: 34 }
  safeArea.set({
    enabled: true,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    initialMetrics: { insets, frame: { ...frame, height: 280 } },
  })
  const form = renderForm(0, 800)
  expect(form.bottomInset()).toBe(34)
})

test('a custom render host still measures and avoids the keyboard', () => {
  const measureInWindow = vi.fn(
    (done: (x: number, y: number, w: number, h: number) => void) => done(0, 0, 390, 800)
  )
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <KeyboardAvoidingView render={<View testID="custom" />}>
        <View testID="submit" />
      </KeyboardAvoidingView>
    </ThestralUIProvider>,
    { createNodeMock: () => ({ measureInWindow }) }
  )
  expect(tree.getByTestId('custom')).toBeTruthy()
  emit('keyboardWillShow', 500)
  expect(measureInWindow).toHaveBeenCalled()
  expect(submitInset(tree)).toBe(300)
})

test('an ancestor can move the form without issuing a child layout event', () => {
  vi.useFakeTimers()
  let y = 100
  const measureInWindow = vi.fn(
    (done: (x: number, y: number, w: number, h: number) => void) => done(0, y, 390, 400)
  )
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <KeyboardAvoidingView>
        <View testID="submit" />
      </KeyboardAvoidingView>
    </ThestralUIProvider>,
    { createNodeMock: () => ({ measureInWindow }) }
  )
  try {
    emit('keyboardWillShow', 500)
    y = 200
    act(() => {
      vi.advanceTimersByTime(120)
    })
    expect(submitInset(tree)).toBe(100)
    emit('keyboardWillHide', 800)
    measureInWindow.mockClear()
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(measureInWindow).not.toHaveBeenCalled()
  } finally {
    tree.unmount()
    vi.useRealTimers()
  }
})

function submitInset(tree: ReturnType<typeof render>) {
  let content = tree.getByTestId('submit').parent
  while (content && typeof content.type !== 'string') content = content.parent
  return Object.assign({}, ...[content?.props.style].flat(Infinity)).marginBottom ?? 0
}

test('a docked keyboard still covers a form extending just below the screen', () => {
  const form = renderForm(10, 800)
  emit('keyboardWillShow', 500)
  expect(form.bottomInset()).toBe(310)
})

test('polls cannot starve slower native measurement callbacks', () => {
  vi.useFakeTimers()
  try {
    const pending: (() => void)[] = []
    const form = renderForm(0, 800, 390, pending)
    act(() => pending.splice(0).forEach((measure) => measure()))
    emit('keyboardWillShow', 500)
    act(() => {
      vi.advanceTimersByTime(140)
      pending.shift()!()
    })
    expect(form.bottomInset()).toBe(300)
  } finally {
    vi.useRealTimers()
  }
})

test('an empty horizontal intersection does not lift an action', () => {
  const form = renderForm(0, 800, 0)
  emit('keyboardWillShow', 500, { screenX: -10 })
  expect(form.bottomInset()).toBe(0)
  form.unmount()
  const full = renderForm(0, 800)
  emit('keyboardWillChangeFrame', 500, { screenX: 100, width: 0 })
  expect(full.bottomInset()).toBe(0)
})
