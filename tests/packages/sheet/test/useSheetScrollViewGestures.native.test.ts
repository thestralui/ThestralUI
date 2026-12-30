import { describe, expect, test, vi } from 'vitest'

// Each case constructs one set of handlers with one persistent gesture state.
vi.mock('react', () => ({ useState: (initialize: () => unknown) => [initialize()] }))

import { useSheetScrollViewGestures } from '@thestralui/ui/components/overlays/sheet/use-sheet-scroll-view-gestures.native'

const touch = (pageY: number) => ({ nativeEvent: { pageY } }) as any

describe('useSheetScrollViewGestures (native)', () => {
  test('a tap with small drift does not claim the responder after a gesture elsewhere', () => {
    const gestures = useSheetScrollViewGestures({
      scrollRef: { current: null },
      scrollBridge: { y: 0, scrollStartY: -1 } as any,
      hasScrollableContent: true,
      scrollEnabled: true,
      setScrollEnabled: () => {},
    })

    // a previous gesture ends at y=100
    gestures.onTouchStart(touch(100))
    gestures.onMoveShouldSetResponder(touch(100))

    // a tap on a button at y=400 drifts 3px
    gestures.onTouchStart(touch(400))
    expect(gestures.onMoveShouldSetResponder(touch(403))).toBe(false)

    // a real drag from the same touch still claims it
    expect(gestures.onMoveShouldSetResponder(touch(420))).toBe(true)
  })

  // rn ScrollView overrides onStartShouldSetResponder without forwarding it,
  // so only the handlers it forwards may run here
  test('releasing a scroll of the content frees the sheet', () => {
    const scrollBridge = {
      y: 0,
      scrollStartY: -1,
      scrollLock: false,
      paneY: 0,
      paneMinY: 0,
      release: vi.fn(),
    } as any
    const gestures = useSheetScrollViewGestures({
      scrollRef: { current: null },
      scrollBridge,
      hasScrollableContent: true,
      scrollEnabled: true,
      setScrollEnabled: () => {},
    })

    gestures.onTouchStart(touch(400))
    expect(gestures.onMoveShouldSetResponder(touch(380))).toBe(true)
    gestures.onResponderMove(touch(380))
    gestures.onResponderMove(touch(360))
    expect(scrollBridge.scrollLock).toBe(true)

    gestures.onResponderRelease()
    expect(scrollBridge.scrollLock).toBe(false)
    expect(scrollBridge.release).toHaveBeenCalledTimes(1)
  })
})
