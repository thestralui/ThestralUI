import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
import { usePointerEvents } from '../../packages/thestralui/src/setup/styling/helpers/pointerEvents.native'
test('a child-originating contact exits and reenters against its measured parent', async () => {
  const enter = vi.fn(),
    leave = vi.fn()
  const events: Record<string, (event: unknown) => void> = {}
  function Receiver() {
    usePointerEvents({ onPointerEnter: enter, onPointerLeave: leave }, events)
    return null
  }
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(<Receiver />)
    })
    events.onLayout({ nativeEvent: { layout: { width: 100, height: 40 } } })
    const currentTarget = {
      measure(report: (...values: number[]) => void) {
        report(0, 0, 100, 40, 200, 100)
      },
    }
    const target = {}
    function send(key: string, pageX: number, locationX: number) {
      events[key]({
        currentTarget,
        target,
        nativeEvent: { identifier: 5, pageX, pageY: 115, locationX, locationY: 5 },
      })
    }
    send('onTouchStart', 295, 5)
    send('onTouchMove', 304, 14)
    expect(leave).toHaveBeenCalledOnce()
    send('onTouchMove', 282, -8)
    expect(enter).toHaveBeenCalledTimes(2)
    send('onTouchEnd', 282, -8)
  } finally {
    await act(async () => tree?.unmount())
  }
})
