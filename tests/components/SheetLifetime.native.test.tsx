import { createAnimations } from 'thestralui/animations/reanimated'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { Activity, useMemo } from 'react'
import Renderer, { act } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return { ...native, Keyboard: { ...native.Keyboard, metrics: vi.fn() } }
})

const driver = createAnimations({})
const running = new Set<object>()
const completions: (() => void)[] = []
const config = createThestralUI({
  ...getDefaultThestralUIConfig(),
  animations: {
    ...driver,
    useAnimatedNumber(initial: Parameters<typeof driver.useAnimatedNumber>[0]) {
      const number = driver.useAnimatedNumber(initial)
      return useMemo(
        () => ({
          ...number,
          setValue(...[value, options, finish]: Parameters<typeof number.setValue>) {
            if (options?.type === 'direct') return number.setValue(value, options, finish)
            running.add(number.getInstance())
            if (finish) completions.push(finish)
            number.setValue(value, options)
          },
          stop() {
            running.delete(number.getInstance())
            number.stop()
          },
        }),
        [number]
      )
    },
  },
})

let tree: Renderer.ReactTestRenderer
afterEach(async () => {
  await act(async () => tree?.unmount())
  vi.useRealTimers()
  running.clear()
  completions.length = 0
})

const onTransition = vi.fn()
const body = (
  <Sheet modal open snapPoints={[50]} onTransition={onTransition}>
    <Sheet.Container testID="hours" />
  </Sheet>
)
function route(visible: boolean, key = 0) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <PortalProvider>
        <Activity mode={visible ? 'visible' : 'hidden'} key={key}>
          {body}
        </Activity>
      </PortalProvider>
    </ThestralUIProvider>
  )
}

function show(scene: React.ReactElement) {
  return act(async () => tree.update(scene))
}

async function measure() {
  await act(async () => {
    for (const node of tree.root.findAll((n) => typeof n.props.onLayout === 'function')) {
      node.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 800 } },
      })
    }
  })
}

test('cancels the measured first-open delay on unmount and resumes it on reveal', async () => {
  vi.useFakeTimers()
  await act(async () => {
    tree = Renderer.create(route(true))
  })
  const starting = vi.getTimerCount()
  for (let i = 0; i < 50; i++) {
    if (i) await show(route(true, i))
    await measure()
    expect(vi.getTimerCount()).toBeGreaterThan(starting)
    await show(route(false, i))
    expect(vi.getTimerCount()).toBe(starting)
    await act(async () => {
      vi.advanceTimersByTime(20)
    })
    expect(running.size).toBe(0)
    await show(route(true, i))
    await act(async () => {
      vi.advanceTimersByTime(20)
    })
    expect(running.size).toBe(1)
    await show(<></>)
    expect(running.size).toBe(0)
  }
}, 20000)

test('stops an active motion and ignores late completions across 50 hide/reveal cycles', async () => {
  vi.useFakeTimers()
  await act(async () => {
    tree = Renderer.create(route(true))
  })
  await measure()
  await act(async () => {
    vi.advanceTimersByTime(20)
  })
  for (let i = 0; i < 50; i++) {
    expect(running.size).toBe(1)
    const late = completions.at(-1)!
    expect(late).toBeTypeOf('function')
    await show(route(false))
    expect(running.size).toBe(0)
    const count = onTransition.mock.calls.length
    await act(async () => {
      late()
      vi.advanceTimersByTime(2000)
    })
    expect(onTransition.mock.calls).toHaveLength(count)
    await show(route(true))
    await act(async () => late())
    expect(onTransition.mock.calls.at(-1)?.[0].phase).toBe('start')
    expect(tree.root.findAllByProps({ testID: 'hours' }).length).toBeGreaterThan(0)
  }
  await show(<></>)
  expect(running.size).toBe(0)
}, 20000)

test('ignores a queued layout delivered to the detached sheet surface', async () => {
  vi.useFakeTimers()
  await act(async () => {
    tree = Renderer.create(route(true))
  })
  const surface = tree.root.find(
    (n) => n.props.disableClassName === true && typeof n.props.onLayout === 'function'
  )
  const handler = surface.props.onLayout
  await show(route(false))
  const read = vi.fn(() => ({ layout: { x: 0, y: 0, width: 390, height: 800 } }))
  await act(async () =>
    handler({
      get nativeEvent() {
        return read()
      },
    })
  )
  expect(read).not.toHaveBeenCalled()
  await show(route(true))
  await act(async () =>
    handler({
      get nativeEvent() {
        return read()
      },
    })
  )
  expect(read).toHaveBeenCalled()
})

test('reads current keyboard geometry on reveal after missing a change while hidden', async () => {
  const { Keyboard } = await import('react-native')
  const { useKeyboardControllerSheet } = await vi.importActual<
    typeof import('@thestralui/ui/components/overlays/sheet/use-keyboard-controller-sheet.native')
  >(
    '../../packages/ui/dist/esm/components/overlays/sheet/use-keyboard-controller-sheet.native.js'
  )
  const metrics = vi.spyOn(Keyboard, 'metrics')
  metrics.mockReturnValue(undefined)
  function Observer() {
    return String(useKeyboardControllerSheet({ enabled: true }).keyboardHeight)
  }
  const renderInput = (visible: boolean) => (
    <Activity mode={visible ? 'visible' : 'hidden'}>
      <Observer />
    </Activity>
  )
  try {
    await act(async () => {
      tree = Renderer.create(renderInput(true))
    })
    expect(tree.toJSON()).toBe('0')
    await act(async () => tree.update(renderInput(false)))
    metrics.mockClear()
    metrics.mockReturnValue({ screenX: 0, screenY: 500, height: 300, width: 390 })
    expect(metrics).not.toHaveBeenCalled()
    await act(async () => tree.update(renderInput(true)))
    expect(tree.toJSON()).toBe('300')
    await act(async () => tree.update(renderInput(false)))
    metrics.mockReturnValue(undefined)
    await act(async () => tree.update(renderInput(true)))
    expect(tree.toJSON()).toBe('0')
  } finally {
    metrics.mockRestore()
  }
})
