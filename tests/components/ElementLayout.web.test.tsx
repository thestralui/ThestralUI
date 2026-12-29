import { act, fireEvent, render } from '@testing-library/react'
import { Button, XGroup } from 'thestralui'
import { useRef, useState, type PropsWithChildren } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import {
  enable,
  LayoutMeasurementController,
  registerLayoutNode,
  useElementLayout,
  type LayoutEvent,
} from 'thestralui/hooks'

const lastId = vi.hoisted(() => ({ current: '' }))
vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>()
  return {
    ...react,
    useId() {
      return (lastId.current = react.useId())
    },
  }
})

const { observers, positions } = vi.hoisted(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    setTimeout(() => callback(performance.now()), 16)
  )
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))
  const positions = new Map<IntersectionObserverCallback, Set<Element>>()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      targets = new Set<Element>()
      constructor(readonly callback: IntersectionObserverCallback) {
        positions.set(callback, this.targets)
      }
      observe(el: Element) {
        this.targets.add(el)
      }
      unobserve(el: Element) {
        this.targets.delete(el)
      }
    }
  )
  const observers = new Map<ResizeObserverCallback, Set<Element>>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      targets = new Set<Element>()
      constructor(readonly notify: ResizeObserverCallback) {
        observers.set(notify, this.targets)
      }
      observe(el: Element) {
        this.targets.add(el)
      }
      unobserve(el: Element) {
        this.targets.delete(el)
      }
      disconnect() {
        this.targets.clear()
      }
    }
  )
  return { observers, positions }
})

function resize(...elements: HTMLElement[]) {
  act(() => {
    for (const [notify, observed] of observers) {
      const entries = elements
        .filter((el) => observed.has(el))
        .map((target) => ({
          target,
          contentRect: target.getBoundingClientRect(),
          contentBoxSize: [],
          borderBoxSize: [],
          devicePixelContentBoxSize: [],
        }))
      if (entries.length) notify(entries, {} as ResizeObserver)
    }
  })
}

function Frame({
  name,
  onLayout,
  children,
}: PropsWithChildren<{ name: string; onLayout: (event: LayoutEvent) => void }>) {
  const ref = useRef<{ host: HTMLDivElement | null }>({ host: null })
  useElementLayout(ref, onLayout)
  return (
    <div
      ref={(node) => {
        ref.current.host = node
      }}
      data-testid={name}
    >
      {children}
    </div>
  )
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('the first resize reaches a loaded rail before a filter replaces it', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  enable()
  function Rail() {
    const [pending, setPending] = useState<number>()
    const lastHeight = useRef(0)
    return (
      <>
        <button type="button" onClick={() => setPending(lastHeight.current)}>
          Filter
        </button>
        {pending !== undefined ? (
          <div data-testid="pending" style={{ height: pending }} />
        ) : (
          <Frame
            name="loaded"
            onLayout={(event) => {
              lastHeight.current = event.nativeEvent.layout.height
            }}
          >
            <Frame name="card" onLayout={() => {}} />
          </Frame>
        )}
      </>
    )
  }
  const view = render(<Rail />)
  const loaded = view.getByTestId('loaded'),
    card = view.getByTestId('card')
  // Capture a position sample before the cards acquire their size.
  await act(async () => vi.advanceTimersByTime(32))
  const [deliver, targets] = [...positions].find(([, nodes]) => nodes.has(loaded))!
  const oldEntries = [...targets].map((target) => {
    const bounds = target.getBoundingClientRect()
    return {
      target,
      boundingClientRect: bounds,
      intersectionRect: bounds,
      rootBounds: null,
      time: performance.now(),
      isIntersecting: true,
      intersectionRatio: 1,
    }
  })
  vi.advanceTimersByTime(1)
  const rect = new DOMRect(0, 0, 208, 420)
  for (const el of [loaded, card])
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(rect)
  resize(card, loaded)
  await act(async () => deliver(oldEntries, {} as IntersectionObserver))
  fireEvent.click(view.getByRole('button', { name: 'Filter' }))
  expect(view.getByTestId('pending').style.height).toBe('420px')
  expect(
    [...observers.values()].some((nodes) => nodes.has(loaded) || nodes.has(card))
  ).toBe(false)
  view.unmount()
})

test('resized hosts use the configured geometry and respect suspended layout', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  enable()
  const onLayout = vi.fn()
  const frame = (disable: boolean) => (
    <LayoutMeasurementController disable={disable}>
      <Frame name="box" onLayout={onLayout} />
    </LayoutMeasurementController>
  )
  const view = render(frame(false))
  const el = view.getByTestId('box')
  const bounds = vi
    .spyOn(el, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 200, 160))
  resize(el)
  expect(onLayout.mock.lastCall?.[0].nativeEvent.layout.height).toBe(160)
  view.rerender(frame(true))
  onLayout.mockClear()
  bounds.mockReturnValue(new DOMRect(0, 0, 240, 200))
  resize(el)
  expect(onLayout).not.toHaveBeenCalled()
  view.rerender(frame(false))
  vi.stubGlobal('__THESTRALUI_ONLAYOUT_PRETRANSFORM', true)
  try {
    Object.defineProperty(el, 'offsetHeight', { value: 100 })
    resize(el)
    expect(onLayout.mock.lastCall?.[0].nativeEvent.layout.height).toBe(100)
    onLayout.mockClear()
    resize(el)
    expect(onLayout).not.toHaveBeenCalled()
  } finally {
    vi.stubGlobal('__THESTRALUI_ONLAYOUT_PRETRANSFORM', false)
    view.unmount()
  }
})

test('the last layout host cancels delayed frames and in-flight position observations', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  enable()
  const onLayout = vi.fn()
  const mounted = () => render(<Frame name="tile" onLayout={onLayout} />)
  const pending = () =>
    [...positions.values()].reduce((sum, targets) => sum + targets.size, 0)
  const baseline = vi.getTimerCount()
  for (const delay of [0, 1, 32]) {
    const page = mounted()
    if (delay) await act(async () => vi.advanceTimersByTime(delay))
    if (delay === 32) expect(pending()).toBeGreaterThan(0)
    page.unmount()
    expect({ timers: vi.getTimerCount(), targets: pending() }).toEqual({
      timers: baseline,
      targets: 0,
    })
  }
})

test('disposing a disabled layout controller releases its scope id', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  enable()
  const view = render(
    <LayoutMeasurementController disable>{null}</LayoutMeasurementController>
  )
  const id = lastId.current
  expect(id).toBeTruthy()
  view.unmount()
  const node = document.body.appendChild(document.createElement('div'))
  const changed = vi.fn()
  const release = registerLayoutNode(node, changed, id)
  try {
    resize(node)
    expect(changed).toHaveBeenCalledOnce()
  } finally {
    release()
    node.remove()
  }
})

test('a controller disabled during a position sample skips its queued geometry', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  enable()
  const changed = vi.fn()
  const tile = <Frame name="tile" onLayout={changed} />
  const route = (disable: boolean) => (
    <LayoutMeasurementController disable={disable}>{tile}</LayoutMeasurementController>
  )
  const page = render(route(false))
  const node = page.getByTestId('tile')
  try {
    await act(async () => vi.advanceTimersByTime(32))
    const [deliver, targets] = [...positions].find(([, nodes]) => nodes.has(node))!
    const rect = new DOMRect(0, 0, 200, 80)
    const entries = [...targets].map(
      (target) =>
        ({
          target,
          boundingClientRect: rect,
          time: performance.now(),
        }) as IntersectionObserverEntry
    )
    page.rerender(route(true))
    changed.mockClear()
    await act(async () => deliver(entries, {} as IntersectionObserver))
    expect(changed).not.toHaveBeenCalled()
    await act(async () => vi.advanceTimersByTime(500))
    expect(vi.getTimerCount()).toBe(0)
    page.rerender(route(false))
    vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(rect)
    resize(node)
    expect(changed).toHaveBeenCalled()
  } finally {
    page.unmount()
  }
})

test('intrinsic JSX hosts deliver layout to grouped controls without leaking onLayout to the DOM', async () => {
  const { createThestralUI, ThestralUIProvider, View } =
    await import('thestralui/styling')
  const { getDefaultThestralUIConfig } = await import('@thestralui/test-config')
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  const error = vi.spyOn(console, 'error')
  const first = vi.fn()
  const second = vi.fn()
  const third = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <XGroup>
        <XGroup.Item>
          <Button disabled onLayout={first}>
            Back
          </Button>
        </XGroup.Item>
        <XGroup.Item>
          <Button onLayout={second}>Next</Button>
        </XGroup.Item>
      </XGroup>
      <View render={<button type="button" />} onLayout={third}>
        Apply
      </View>
    </ThestralUIProvider>
  )
  try {
    for (const [name, listener] of [
      ['Back', first],
      ['Next', second],
      ['Apply', third],
    ] as const) {
      const node = page.getByRole('button', { name })
      vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(new DOMRect(15, 8, 80, 36))
      resize(node)
      expect(listener.mock.lastCall?.[0].nativeEvent.layout).toMatchObject({
        width: 80,
        height: 36,
      })
    }
    expect(error.mock.calls.flat().join(' ')).not.toContain('onLayout')
  } finally {
    page.unmount()
  }
})

test('a scaled switch travels the untransformed distance and still calls the thumb listener', async () => {
  const { Switch } = await import('@thestralui/ui/components/forms/switch/index')
  const { createThestralUI, ThestralUIProvider } = await import('thestralui/styling')
  const { getDefaultThestralUIConfig } = await import('@thestralui/test-config')
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  enable()
  const layout = vi.fn()
  const scene = (checked: boolean) => (
    <ThestralUIProvider config={config}>
      <Switch checked={checked}>
        <Switch.Thumb data-testid="knob" disableClassName onLayout={layout} />
      </Switch>
    </ThestralUIProvider>
  )
  const view = render(scene(false))
  try {
    const thumb = view.getByTestId('knob')
    const track = thumb.parentElement!
    for (const [el, width] of [
      [thumb, 20],
      [track, 50],
    ] as const) {
      Object.defineProperty(el, 'offsetWidth', { value: width, configurable: true })
      vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 2 * width, 40)
      )
    }
    resize(track, thumb)
    await act(async () => vi.advanceTimersByTime(40))
    view.rerender(scene(true))
    expect(layout).toHaveBeenCalled()
    expect(thumb.style.cssText).toContain('30px')
  } finally {
    view.unmount()
  }
})
