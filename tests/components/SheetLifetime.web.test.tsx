import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Sheet, useSheetContext } from '@thestralui/ui/components/overlays/sheet/index'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { Activity, useLayoutEffect } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('samples the viewport only while a sheet is connected and samples again on reveal', () => {
  const viewport = Object.assign(new EventTarget(), { height: 800 })
  vi.stubGlobal('visualViewport', viewport)
  const add = vi.spyOn(viewport, 'addEventListener')
  const remove = vi.spyOn(viewport, 'removeEventListener')
  let height = 800
  const read = vi
    .spyOn(document.documentElement, 'clientHeight', 'get')
    .mockImplementation(() => height)
  const outstanding = () =>
    add.mock.calls.filter(([event]) => event === 'resize').length -
    remove.mock.calls.filter(([event]) => event === 'resize').length
  const sheet = (
    <Sheet open>
      <Sheet.Background />
      <Sheet.Container />
    </Sheet>
  )
  const content = (visible: boolean, key: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity key={key} mode={visible ? 'visible' : 'hidden'}>
        {sheet}
      </Activity>
    </ThestralUIProvider>
  )
  const view = render(content(true, 0))
  for (let i = 0; i < 50; i++) {
    expect(outstanding()).toBe(1)
    view.rerender(content(false, i))
    expect(outstanding()).toBe(0)
    read.mockClear()
    height += 10
    viewport.dispatchEvent(new Event('resize'))
    expect(read).not.toHaveBeenCalled()
    view.rerender(content(true, i))
    expect(read).toHaveBeenCalled()
    view.rerender(content(true, i + 1))
    expect(outstanding()).toBe(1)
  }
  view.unmount()
  expect(outstanding()).toBe(0)
}, 20000)

test('releasing a drag past the bottom stop requests dismissal exactly once', () => {
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 0, 320, 400)
  )
  const onOpenChange = vi.fn()
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Sheet
        modal
        open
        snapPoints={[50]}
        dismissOnSnapToBottom
        onOpenChange={onOpenChange}
      >
        <Sheet.Handle testID="handle" />
        <Sheet.Container />
      </Sheet>
    </ThestralUIProvider>
  )
  const handle = view.getByTestId('handle')
  const drag = (type: string, clientY: number, timeStamp: number) => {
    const event = new MouseEvent(type, {
      bubbles: true,
      buttons: type === 'mouseup' ? 0 : 1,
      clientX: 160,
      clientY,
    })
    Object.defineProperty(event, 'timeStamp', { value: timeStamp })
    fireEvent(handle, event)
  }
  drag('mousedown', 400, 100)
  drag('mousemove', 430, 150)
  drag('mousemove', 760, 450)
  expect(onOpenChange).not.toHaveBeenCalled()
  drag('mouseup', 760, 500)
  expect(onOpenChange.mock.calls).toEqual([[false]])
})

test('releases document selection when navigation interrupts a sheet drag', () => {
  function Body() {
    const { scrollBridge, setFrameSize } = useSheetContext()
    useLayoutEffect(() => setFrameSize(320), [setFrameSize])
    return (
      <button type="button" onClick={() => scrollBridge?.startPanDrag?.()}>
        Drag
      </button>
    )
  }
  const sheet = (
    <Sheet open>
      <Sheet.Container>
        <Body />
      </Sheet.Container>
    </Sheet>
  )
  const scene = (visible: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={visible ? 'visible' : 'hidden'}>{sheet}</Activity>
    </ThestralUIProvider>
  )
  const view = render(scene(true))
  const locked = () =>
    Array.from(document.head.querySelectorAll('style')).some((style) =>
      (style.textContent || style.innerText)?.includes('user-select: none !important')
    )
  for (let i = 0; i < 2; i++) {
    fireEvent.click(view.getByRole('button', { name: 'Drag' }))
    expect(locked()).toBe(true)
    view.rerender(scene(false))
    expect(locked()).toBe(false)
    view.rerender(scene(true))
    expect(locked()).toBe(false)
  }
  fireEvent.click(view.getByRole('button', { name: 'Drag' }))
  view.unmount()
  expect(locked()).toBe(false)
})

test('a retained fit sheet with keyboard avoidance does no layout reads on hidden prop updates', () => {
  const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0 })
  vi.stubGlobal('visualViewport', viewport)
  const read = vi
    .spyOn(document.documentElement, 'clientHeight', 'get')
    .mockReturnValue(800)
  function Geometry() {
    return (
      <span data-testid="anchor-height">{Sheet.useAnimatedPosition().screenSize}</span>
    )
  }
  const route = (visible: boolean, title: string) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={visible ? 'visible' : 'hidden'}>
        <Sheet open snapPointsMode="fit" moveOnKeyboardChange aria-label={title}>
          <Sheet.Container>
            <Sheet.ScrollView>
              <Geometry />
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </Activity>
    </ThestralUIProvider>
  )
  const view = render(route(false, 'Venue'))
  expect(read).not.toHaveBeenCalled()
  view.rerender(route(true, 'Venue'))
  expect(read).toHaveBeenCalled()
  expect(view.getByTestId('anchor-height').textContent).toBe('800')
  read.mockReturnValue(900)
  act(() => viewport.dispatchEvent(new Event('resize')))
  expect(view.getByTestId('anchor-height').textContent).toBe('900')
  view.rerender(route(false, 'Venue'))
  read.mockClear()
  view.rerender(route(false, 'Hours'))
  expect(read).not.toHaveBeenCalled()
  read.mockReturnValue(700)
  view.rerender(route(true, 'Hours'))
  expect(view.getByTestId('anchor-height').textContent).toBe('700')
  expect(read).toHaveBeenCalled()
})

test('a fitted modal accepts its first child layout at mount and on Activity reveal', () => {
  let height = 640
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockImplementation(
    () => height
  )
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 0, 320, height)
  )
  function Geometry() {
    const context = useSheetContext()
    if (context.onlyShowContainer) throw new Error('Expected the custom sheet')
    const { screenSize, frameSize } = context
    return (
      <span data-testid="measured">
        {screenSize}/{frameSize}
      </span>
    )
  }
  const sheet = (
    <Sheet modal open snapPointsMode="fit" moveOnKeyboardChange>
      <Sheet.Container>
        <Geometry />
      </Sheet.Container>
    </Sheet>
  )
  const scene = (visible: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={visible ? 'visible' : 'hidden'}>{sheet}</Activity>
    </ThestralUIProvider>
  )
  const view = render(scene(true))
  expect(view.getByTestId('measured').textContent).toBe('640/640')
  view.rerender(scene(false))
  view.rerender(scene(true))
  expect(view.getByTestId('measured').textContent).toBe('640/640')
  view.rerender(scene(false))
  height = 480
  view.rerender(scene(true))
  expect(view.getByTestId('measured').textContent).toBe('480/480')
})

test('a hidden sheet retains the keyboard offset until its viewport listener reconnects', () => {
  let top = 30
  const offset = vi.fn(() => top)
  const viewport = Object.assign(new EventTarget(), { height: 500 })
  Object.defineProperty(viewport, 'offsetTop', { get: offset })
  vi.stubGlobal('visualViewport', viewport)
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
  function Geometry() {
    const context = useSheetContext()
    if (context.onlyShowContainer) throw new Error('Expected the custom sheet')
    return <span data-testid="keyboard">{String(context.isKeyboardVisible)}</span>
  }
  const scene = (visible: boolean, first: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <input aria-label="Search" />
      <Activity mode={visible ? 'visible' : 'hidden'}>
        <Sheet
          open
          moveOnKeyboardChange
          snapPointsMode="constant"
          snapPoints={[first, 200]}
        >
          <Sheet.Container>
            <Geometry />
          </Sheet.Container>
        </Sheet>
      </Activity>
    </ThestralUIProvider>
  )
  const view = render(scene(true, 360))
  act(() => view.getByRole('textbox').focus())
  expect(view.getByTestId('keyboard').textContent).toBe('true')
  view.rerender(scene(false, 360))
  offset.mockClear()
  top = 55
  view.rerender(scene(false, 300))
  expect(offset).not.toHaveBeenCalled()
  view.rerender(scene(true, 300))
  expect(offset).toHaveBeenCalled()
  expect(view.getByTestId('keyboard').textContent).toBe('true')
})

test('a fitted modal closed before its first layout unmounts and can reopen', async () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 0, 0)
  )
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Sheet
        modal
        open={open}
        snapPointsMode="fit"
        snapPoints={['fit']}
        unmountChildrenWhenHidden
      >
        <Sheet.Overlay />
        <Sheet.Container data-testid="venue-hours">
          <Sheet.ScrollView>Hours</Sheet.ScrollView>
        </Sheet.Container>
      </Sheet>
    </ThestralUIProvider>
  )
  const view = render(scene(false))
  expect(view.queryByTestId('venue-hours')).toBeNull()
  view.rerender(scene(true))
  expect(view.getByTestId('venue-hours')).toBeTruthy()
  view.rerender(scene(false))
  await waitFor(() => expect(view.queryByTestId('venue-hours')).toBeNull())
  view.rerender(scene(true))
  expect(view.getByTestId('venue-hours')).toBeTruthy()
})

function captureSheetObserver() {
  let report!: (entries: Partial<IntersectionObserverEntry>[]) => void
  const rows = new Set<Element>()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: typeof report) {
        report = callback
      }
      observe(node: Element) {
        rows.add(node)
      }
      unobserve(node: Element) {
        rows.delete(node)
      }
      disconnect() {
        rows.clear()
      }
    }
  )
  return {
    rows,
    report: (entries: Partial<IntersectionObserverEntry>[]) => report(entries),
  }
}

test('a row below a partial sheet cannot receive focus until it comes into view', () => {
  const { rows, report } = captureSheetObserver()
  function Layout() {
    const { setFrameSize } = useSheetContext()
    useLayoutEffect(() => {
      setFrameSize(640)
    }, [setFrameSize])
    return <button type="button">End</button>
  }
  const scene = (position: number) => (
    <ThestralUIProvider config={config}>
      <Sheet open modal={false} position={position} snapPoints={[80, 30]}>
        <Sheet.Container>
          <Layout />
        </Sheet.Container>
      </Sheet>
    </ThestralUIProvider>
  )
  const view = render(scene(1))
  const end = view.getByRole('button', { name: 'End' })
  expect(rows.has(end)).toBe(true)
  const hidden = {
    target: end,
    isIntersecting: false,
    boundingClientRect: DOMRect.fromRect({ y: 430, width: 40, height: 40 }),
    rootBounds: DOMRect.fromRect({ width: 280, height: 240 }),
  }
  report([hidden])
  expect(end.hasAttribute('inert')).toBe(true)
  report([
    {
      ...hidden,
      isIntersecting: true,
      boundingClientRect: DOMRect.fromRect({ y: 100, width: 40, height: 40 }),
    },
  ])
  expect(end.hasAttribute('inert')).toBe(false)
  report([hidden])
  view.rerender(scene(0))
  expect(end.hasAttribute('inert')).toBe(false)
})

test('a visible row wrapper cannot expose nested controls below the partial stop', async () => {
  const { observeSheetRows } =
    await import('../../packages/platforms/web/src/rendering/sheet-rows')
  const { rows, report } = captureSheetObserver()
  const frame = document.createElement('section')
  frame.innerHTML = '<div><button>Start</button><div><button>End</button></div></div>'
  const end = frame.querySelectorAll('button')[1]
  const stop = observeSheetRows(frame)
  try {
    expect(rows.has(end)).toBe(true)
    const below = {
      target: end,
      isIntersecting: false,
      boundingClientRect: DOMRect.fromRect({ y: 360, width: 44, height: 44 }),
      rootBounds: DOMRect.fromRect({ width: 280, height: 240 }),
    }
    report([below])
    expect(end.hasAttribute('inert')).toBe(true)
    const wrapper = end.parentElement!
    wrapper.remove()
    await Promise.resolve()
    expect(rows.has(end)).toBe(false)
    expect(end.hasAttribute('inert')).toBe(false)
    frame.firstElementChild!.append(wrapper)
    await Promise.resolve()
    expect(rows.has(end)).toBe(true)
    report([below])
    expect(end.hasAttribute('inert')).toBe(true)
  } finally {
    stop()
  }
  expect(end.hasAttribute('inert')).toBe(false)
})
