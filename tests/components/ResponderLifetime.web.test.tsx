import { PanResponder } from '@thestralui/react-native-pan-responder'
import {
  getResponderPaths,
  type ResponderConfig,
  useResponderEvents,
} from '@thestralui/react-native-use-responder-events'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Activity, type ReactNode, useRef } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

function Surface({
  config,
  children,
  name = 'surface',
  elementKey,
}: {
  config: ResponderConfig
  children?: ReactNode
  name?: string
  elementKey?: string
}) {
  const host = useRef<HTMLDivElement>(null)
  useResponderEvents(host, config)
  return (
    <div key={elementKey} ref={host} data-testid={name}>
      {children}
    </div>
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

test('fifty visits and fifty retained reveals release the responder registry and its document and window listeners', () => {
  const screen = render(null)
  const claim = () => true
  const config = { onStartShouldSetResponder: claim }
  const scene = (mode: 'hidden' | 'visible') => (
    <Activity mode={mode}>
      <Surface config={config} />
    </Activity>
  )
  const docAdd = vi.spyOn(document, 'addEventListener')
  const docRemove = vi.spyOn(document, 'removeEventListener')
  const winAdd = vi.spyOn(window, 'addEventListener')
  const winRemove = vi.spyOn(window, 'removeEventListener')

  const write = vi.spyOn(Map.prototype, 'set')
  screen.rerender(scene('visible'))
  const index = write.mock.calls.findIndex(
    ([, config]) => config?.onStartShouldSetResponder === claim
  )
  expect(index).toBeGreaterThanOrEqual(0)
  const registry = write.mock.contexts[index] as Map<string, ResponderConfig>
  write.mockRestore()
  const idle = registry.size - 1
  const handler = docAdd.mock.calls.find(([type]) => type === 'touchstart')![1]
  function registrations(calls: [string, unknown, unknown?][]) {
    return calls
      .filter(([, listener]) => listener === handler)
      .map(([type, , options]) => [type, options])
      .sort()
  }
  const docActive = registrations(docAdd.mock.calls)
  const winActive = registrations(winAdd.mock.calls)
  expect(docActive).toHaveLength(13)
  expect(winActive).toEqual([['blur', undefined]])

  for (const exit of ['unmount', 'hide']) {
    for (let pass = 0; pass < 50; pass++) {
      screen.rerender(scene('visible'))
      expect(registry.size).toBe(idle + 1)
      const host = screen.getByTestId('surface')
      screen.rerender(exit === 'hide' ? scene('hidden') : null)
      expect(registry.size).toBe(idle)
      expect(getResponderPaths({ composedPath: () => [host] }).idPath).toEqual([])
      expect(registrations(docRemove.mock.calls)).toEqual(docActive)
      expect(registrations(winRemove.mock.calls)).toEqual(winActive)
      docRemove.mockClear()
      winRemove.mockClear()
    }
  }
})

test('touch capture works on the first commit and an active gesture survives callback updates and sibling disposal', () => {
  const claim = vi.fn(() => true)
  const childClaim = vi.fn(() => true)
  const grant = vi.fn()
  const release = vi.fn()
  const terminate = vi.fn()
  const firstMove = vi.fn()
  const nextMove = vi.fn()
  const scene = (move: typeof firstMove, child: boolean) => (
    <Surface
      config={{
        onStartShouldSetResponderCapture: claim,
        onResponderGrant: grant,
        onResponderMove: move,
        onResponderRelease: release,
        onResponderTerminate: terminate,
      }}
    >
      {child && (
        <Surface name="child" config={{ onStartShouldSetResponder: childClaim }} />
      )}
    </Surface>
  )
  const screen = render(scene(firstMove, true))
  const parent = screen.getByTestId('surface')
  const child = screen.getByTestId('child')
  const touch = { identifier: 3, target: child, pageX: 12, pageY: 15 }
  fireEvent.touchStart(child, { touches: [touch], changedTouches: [touch] })
  expect(grant).toHaveBeenCalledTimes(1)
  expect(childClaim).not.toHaveBeenCalled()
  screen.rerender(scene(nextMove, false))
  const moved = { ...touch, target: parent, pageY: 25 }
  fireEvent.touchMove(parent, { touches: [moved], changedTouches: [moved] })
  fireEvent.touchEnd(parent, { touches: [], changedTouches: [moved] })
  expect(firstMove).not.toHaveBeenCalled()
  expect(nextMove).toHaveBeenCalledTimes(1)
  expect(release).toHaveBeenCalledTimes(1)
  expect(terminate).not.toHaveBeenCalled()
})

test('changing the host or hiding a captured responder terminates it and a revealed host accepts fresh input', () => {
  const grant = vi.fn()
  const terminate = vi.fn()
  const config = {
    onStartShouldSetResponder: () => true,
    onResponderGrant: grant,
    onResponderTerminate: terminate,
  }
  const scene = (mode: 'hidden' | 'visible', key: string) => (
    <Activity mode={mode}>
      <Surface config={config} elementKey={key} />
    </Activity>
  )
  const screen = render(scene('visible', 'a'))
  const first = screen.getByTestId('surface')
  fireEvent.mouseDown(first)
  screen.rerender(scene('visible', 'b'))
  expect(terminate).toHaveBeenCalledTimes(1)
  expect(getResponderPaths({ composedPath: () => [first] }).idPath).toEqual([])
  const next = screen.getByTestId('surface')
  fireEvent.mouseDown(next)
  screen.rerender(scene('hidden', 'b'))
  expect(terminate).toHaveBeenCalledTimes(2)
  fireEvent.mouseDown(next)
  expect(grant).toHaveBeenCalledTimes(2)
  screen.rerender(scene('visible', 'b'))
  fireEvent.mouseDown(next)
  expect(grant).toHaveBeenCalledTimes(3)
})

test('completed and interrupted drags suppress clicks for 250 ms without scheduling hidden work', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  const click = vi.fn()
  const { onClickCapture, ...config } = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
  }).panHandlers
  function DragSurface() {
    const ref = useRef<HTMLDivElement>(null)
    useResponderEvents(ref, config)
    return (
      <div ref={ref} data-testid="drag" onClickCapture={onClickCapture} onClick={click} />
    )
  }
  const tree = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
      <DragSurface />
    </Activity>
  )
  const screen = render(tree('visible'))
  const host = screen.getByTestId('drag')
  const idle = vi.getTimerCount()
  fireEvent.mouseDown(host)
  fireEvent.mouseUp(host)
  fireEvent.click(host)
  expect(click).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(idle)
  vi.advanceTimersByTime(249)
  fireEvent.click(host)
  expect(click).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  fireEvent.click(host)
  expect(click).toHaveBeenCalledTimes(1)
  fireEvent.mouseDown(host)
  screen.rerender(tree('hidden'))
  expect(vi.getTimerCount()).toBe(idle)
  vi.advanceTimersByTime(250)
  screen.rerender(tree('visible'))
  fireEvent.click(host)
  expect(click).toHaveBeenCalledTimes(2)
})

test('URL-bearing anchors and their wrapped refs register the actual DOM element', () => {
  const claim = vi.fn(() => true)
  function Link({ wrapped }: { wrapped: boolean }) {
    const ref = useRef<HTMLAnchorElement | { host: HTMLAnchorElement } | null>(null)
    useResponderEvents(ref, { onStartShouldSetResponder: claim })
    return (
      <a
        href="https://outing.example/search"
        ref={(element) => {
          ref.current = wrapped && element ? { host: element } : element
        }}
      >
        Search
      </a>
    )
  }
  for (const wrapped of [false, true]) {
    const view = render(<Link wrapped={wrapped} />)
    const anchor = view.getByRole('link')
    fireEvent.mouseDown(anchor)
    expect(getResponderPaths({ composedPath: () => [anchor] }).idPath).toHaveLength(1)
    expect(claim).toHaveBeenCalledTimes(1)
    view.unmount()
    expect(getResponderPaths({ composedPath: () => [anchor] }).idPath).toHaveLength(0)
    claim.mockClear()
  }
})
