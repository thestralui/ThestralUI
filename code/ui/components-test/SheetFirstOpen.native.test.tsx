import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { PortalProvider } from '@thestralui/portal'
import { Sheet, useSheetContext } from '@thestralui/sheet'
import { Paragraph } from '@thestralui/text'
import { useEffect } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

// a driver that never fires completion callbacks, like a reanimated UI -> JS
// hop lost under load (#4237)
const baseConfig = getDefaultThestralUIConfig()
const baseAnimations = baseConfig.animations as any
const setValueCalls: { value: number; type?: string }[] = []
const droppingAnimations = {
  ...baseAnimations,
  useAnimatedNumber(initial: number) {
    const animated = baseAnimations.useAnimatedNumber(initial)
    return {
      ...animated,
      setValue(value: number, config?: { type?: string }) {
        setValueCalls.push({ value, type: config?.type })
        animated.setValue(value, config)
      },
    }
  },
}
const conf = createThestralUI({ ...baseConfig, animations: droppingAnimations })

let rendered: TestRenderer.ReactTestRenderer | null = null

beforeEach(() => {
  vi.useFakeTimers()
  setValueCalls.length = 0
})

afterEach(async () => {
  await act(async () => {
    rendered?.unmount()
  })
  rendered = null
  vi.useRealTimers()
})

describe('native modal Sheet first open', () => {
  test('animates in even when the driver drops completion callbacks', async () => {
    await act(async () => {
      rendered = TestRenderer.create(
        <ThestralUIProvider config={conf} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <Sheet modal open snapPoints={[50]}>
              <Sheet.Overlay />
              <Sheet.Container>
                <Paragraph>content</Paragraph>
              </Sheet.Container>
            </Sheet>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    await act(async () => {
      for (const node of rendered!.root.findAll(
        (node) => typeof node.props.onLayout === 'function'
      )) {
        node.props.onLayout({
          nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 800 } },
        })
      }
    })
    await act(async () => {
      vi.advanceTimersByTime(2000)
    })

    // after the instant jump offscreen, the sheet must spring up to its snap
    // point instead of waiting forever on a callback that never comes
    expect(setValueCalls.length).toBeGreaterThan(0)
    const [jump, ...after] = setValueCalls
    expect(after.some((c) => c.type === 'spring' && c.value < jump.value)).toBe(true)
  })
})

test('a fitted sheet caps its entire surface and lets the body shrink around a fixed header', async () => {
  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Sheet open snapPointsMode="fit">
          <Sheet.Container testID="frame">
            <Paragraph>Header</Paragraph>
            <Sheet.ScrollView testID="schedule">
              <Paragraph>Hours</Paragraph>
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </ThestralUIProvider>
    )
  })
  await act(async () => {
    for (const node of rendered!.root.findAll(
      (node) => node.props.inset === 0 && typeof node.props.onLayout === 'function'
    )) {
      node.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 640 } },
      })
    }
  })
  const frame = rendered!.root.findAllByProps({ testID: 'frame' }).at(-1)!
  const style = (node: TestRenderer.ReactTestInstance) =>
    Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean))
  const surfaceStyles: unknown[] = []
  for (let node = frame.parent; node; node = node.parent) surfaceStyles.push(style(node))
  expect(surfaceStyles).toContainEqual(
    expect.objectContaining({ position: 'absolute', maxHeight: 640 })
  )
  const scroll = rendered!.root.findAllByProps({ testID: 'schedule' }).map(style)
  expect(scroll).toContainEqual(expect.objectContaining({ flexShrink: 1, minHeight: 0 }))
})

test('a layout listener preserves sheet scroll measurements as the body empties and grows', async () => {
  const recordBridge =
    vi.fn<
      (bridge: NonNullable<ReturnType<typeof useSheetContext>['scrollBridge']>) => void
    >()
  function Body() {
    const { scrollBridge } = useSheetContext()
    useEffect(() => {
      if (scrollBridge) recordBridge(scrollBridge)
    }, [scrollBridge])
    return <Paragraph testID="hours">Hours</Paragraph>
  }
  const onLayout = vi.fn()
  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <Sheet open snapPointsMode="fit">
          <Sheet.Container>
            <Sheet.ScrollView
              testID="schedule"
              accessibilityLabel="Schedule"
              onLayout={onLayout}
            >
              <Body />
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </ThestralUIProvider>
    )
  })
  const scroll = rendered!.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'schedule'
  )
  expect(scroll.props.accessibilityLabel).toBe('Schedule')
  const content = scroll.find(
    (node) =>
      typeof node.type === 'string' &&
      typeof node.props.onLayout === 'function' &&
      node !== scroll
  )
  const layout = (height: number) => ({
    nativeEvent: { layout: { width: 320, height, x: 0, y: 0 } },
  })
  const viewport = layout(200)
  await act(async () => {
    scroll.props.onLayout(viewport)
    content.props.onLayout(layout(100))
  })
  expect(onLayout).toHaveBeenCalledExactlyOnceWith(viewport)
  const bridge = recordBridge.mock.lastCall![0]
  expect(bridge.hasScrollableContent).toBe(false)
  await act(async () => content.props.onLayout(layout(300)))
  expect(bridge.hasScrollableContent).toBe(true)
  await act(async () => content.props.onLayout(layout(0)))
  expect(bridge.hasScrollableContent).toBe(false)
})

test('percent sheets keep the physical-pixel frame height when deriving snap positions', async () => {
  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={conf}>
        <Sheet open snapPoints={[55, 25]}>
          <Sheet.Container />
        </Sheet>
      </ThestralUIProvider>
    )
  })
  const frame = 1320 / 2.625
  await act(async () => {
    for (const node of rendered!.root.findAll(
      (n) => typeof n.props.onLayout === 'function'
    )) {
      node.props.onLayout({
        nativeEvent: { layout: { width: 411, height: frame, x: 0, y: 0 } },
      })
    }
  })
  await act(async () => {
    vi.advanceTimersByTime(2000)
  })
  const snap = setValueCalls.at(-1)!.value
  expect(snap + frame).toBeCloseTo(2400 / 2.625, 3)
})

test('an initially open sheet starts on a visible stop when the default is dismissal', async () => {
  const read = vi.fn()
  function Read() {
    const { position } = useSheetContext()
    useEffect(() => {
      read(position)
    }, [position])
    return null
  }
  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={conf}>
        <Sheet defaultOpen defaultPosition={1} snapPoints={[80]} dismissOnSnapToBottom>
          <Sheet.Container>
            <Read />
          </Sheet.Container>
        </Sheet>
      </ThestralUIProvider>
    )
  })
  expect(read).toHaveBeenLastCalledWith(0)
})
