import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { usePointerEvents } from '../../packages/thestralui/src/setup/styling/helpers/pointerEvents.native'

type Host = {
  setPointerCapture(id: number): void
  releasePointerCapture(id: number): void
  hasPointerCapture(id: number): boolean
}
const trees: ReactTestRenderer[] = []
afterEach(async () => {
  await act(async () => {
    for (const tree of trees.splice(0)) tree.unmount()
  })
})
async function binding(props: Record<string, unknown>) {
  const host = {} as Host
  const received = vi.fn<(handlers: Record<string, (event: unknown) => void>) => void>()
  const listeners = () => received.mock.lastCall![0]
  function Receiver({ handlers }: { handlers: Record<string, unknown> }) {
    const events = Object.fromEntries(
      Object.entries(handlers).filter(
        (pair): pair is [string, (event: unknown) => void] =>
          pair[0].startsWith('onTouch') && typeof pair[1] === 'function'
      )
    )
    usePointerEvents(handlers, events)
    received(events)
    return null
  }
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(<Receiver handlers={props} />)
    trees.push(tree)
  })
  listeners().onLayout?.({ nativeEvent: { layout: { width: 100, height: 50 } } })
  return {
    host,
    listeners,
    update: async (handlers: Record<string, unknown>) => {
      await act(async () => tree.update(<Receiver handlers={handlers} />))
    },
    send(name: string, identifier = 1, x = 10, extra = {}, methods = {}) {
      const event = Object.assign(Object.create(methods), {
        nativeEvent: {
          identifier,
          locationX: x,
          locationY: 12,
          pageX: x,
          pageY: 12,
          ...extra,
        },
        target: host,
        currentTarget: host,
      })
      listeners()['onTouch' + name]?.(event)
    },
  }
}
test('read-only Fabric event fields survive pointer normalization and capture', async () => {
  const down = vi.fn()
  const got = vi.fn()
  const b = await binding({ onPointerDown: down, onGotPointerCapture: got })
  const touch = { identifier: 2, locationX: 10, locationY: 12, pageX: 15, pageY: 20 }
  const event = Object.create(null, {
    nativeEvent: { get: () => touch },
    target: { get: () => b.host },
    currentTarget: { get: () => b.host },
    type: { get: () => 'touchstart' },
  })
  b.listeners().onTouchStart(Object.create(event))
  const pointer = down.mock.calls[0][0]
  expect(pointer.nativeEvent).toBe(touch)
  expect(pointer.target).toBe(b.host)
  expect(pointer.clientX).toBe(15)
  pointer.currentTarget.setPointerCapture(pointer.pointerId)
  expect(got.mock.calls[0][0].type).toBe('gotpointercapture')
  expect(pointer.type).toBe('touchstart')
})
test('touching inside the host dispatches pointer enter before pointer down', async () => {
  const order: string[] = []
  const b = await binding({
    onPointerEnter: () => order.push('enter'),
    onPointerDown: () => order.push('down'),
  })
  b.send('Start')
  expect(order).toEqual(['enter', 'down'])
})
test('standalone leave follows an uncaptured contact outside the host', async () => {
  const leave = vi.fn()
  const b = await binding({ onPointerLeave: leave })
  b.send('Start')
  b.send('Move', 1, 120)
  expect(leave).toHaveBeenCalledOnce()
})
test('canceling a single contact ends its hover preview once', async () => {
  const leave = vi.fn()
  const b = await binding({ onPointerEnter: vi.fn(), onPointerLeave: leave })
  b.send('Start', 5)
  b.send('Cancel', 5)
  expect(leave.mock.calls.map(([event]) => event.pointerId)).toEqual([5])
  b.send('End', 5)
  expect(leave).toHaveBeenCalledOnce()
})
test('one contact crossing the boundary does not clear another contact', async () => {
  const leave = vi.fn()
  const b = await binding({ onPointerEnter: vi.fn(), onPointerLeave: leave })
  b.send('Start', 1)
  b.send('Start', 2)
  b.send('Move', 2, 120)
  b.send('Move', 1, 120)
  expect(leave.mock.calls.map(([event]) => event.pointerId)).toEqual([2, 1])
})
test('contacts leave independently, including cancellation', async () => {
  const leave = vi.fn()
  const b = await binding({ onPointerEnter: vi.fn(), onPointerLeave: leave })
  b.send('Start', 1)
  b.send('Start', 2)
  b.send('Move', 2, 120)
  b.send('Cancel', 1)
  expect(leave.mock.calls.map(([e]) => e.pointerId)).toEqual([2, 1])
})
test('captured drags leave only when released', async () => {
  const leave = vi.fn()
  const b = await binding({
    onPointerDown: vi.fn(),
    onPointerEnter: vi.fn(),
    onPointerLeave: leave,
  })
  b.send('Start')
  b.host.setPointerCapture(1)
  b.send('Move', 1, 120)
  expect(leave).not.toHaveBeenCalled()
  b.send('End', 1, 120)
  expect(leave).toHaveBeenCalledOnce()
})
test('capture transfers between hosts and notifies both owners', async () => {
  const order: string[] = []
  const listen = (name: string) => ({
    onPointerDown: vi.fn(),
    onGotPointerCapture: () => order.push(name + ' got'),
    onLostPointerCapture: () => order.push(name + ' lost'),
  })
  const a = await binding(listen('a'))
  const b = await binding(listen('b'))
  a.send('Start')
  b.send('Start')
  a.host.setPointerCapture(1)
  b.host.setPointerCapture(1)
  expect.soft(a.host.hasPointerCapture(1)).toBe(false)
  expect(b.host.hasPointerCapture(1)).toBe(true)
  b.send('End')
  expect(order).toEqual(['a got', 'a lost', 'b got', 'b lost'])
})
test.each(['prevented', 'removed'] as const)(
  'a %s end cannot leave stale capture',
  async (reason) => {
    const b = await binding({
      onPointerDown: vi.fn(),
      onTouchEnd: (event: { defaultPrevented?: boolean }) => {
        event.defaultPrevented = true
      },
    })
    b.send('Start')
    b.host.setPointerCapture(1)
    if (reason === 'removed') await b.update({})
    b.send('End')
    expect(b.host.hasPointerCapture(1)).toBe(false)
  }
)
test('the first touch is primary and the ending touch has no pressed buttons', async () => {
  const down = vi.fn(),
    up = vi.fn()
  const b = await binding({ onPointerDown: down, onPointerUp: up })
  b.send('Start', 3)
  b.send('Start', 7)
  b.send('End', 3)
  expect(down.mock.calls[0][0]).toMatchObject({ isPrimary: true, button: 0, buttons: 1 })
  expect(down.mock.calls[1][0].isPrimary).toBe(false)
  expect(up.mock.calls[0][0].buttons).toBe(0)
})
test('the native device type, mouse buttons and prototype methods survive normalization', async () => {
  const down = vi.fn(),
    stop = vi.fn()
  const b = await binding({ onPointerDown: down })
  b.send(
    'Start',
    4,
    10,
    { pointerType: 'mouse', button: 2, buttons: 2 },
    { stopPropagation: stop }
  )
  const e = down.mock.calls[0][0]
  expect.soft(e).toMatchObject({ pointerType: 'mouse', button: 2, buttons: 2 })
  e.stopPropagation()
  expect(stop).toHaveBeenCalledOnce()
})
