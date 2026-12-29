import './configure'
import { getGestures } from '@thestralui/ui/runtime/runtime'
import { renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { getGestureHandlerState } from '@thestralui/ui/components/overlays/sheet/gesture-state'
import { useWebSheetPan as useGestureHandlerPan } from '@thestralui/ui/components/overlays/sheet/gesture-sheet-context'

afterEach(() => {
  delete getGestures().sheet
})

test('keeps the ScrollView handler ref stable without constructing a native pan on web', () => {
  const Pan = vi.fn()
  const sheetGestures = {
    ...getGestureHandlerState(),
    enabled: true,
    Gesture: { Pan },
  }
  getGestures().sheet = sheetGestures

  const noop = () => {}
  const { result, rerender } = renderHook(() =>
    useGestureHandlerPan({
      positions: [100, 400],
      frameSize: 600,
      setPosition: noop,
      animateTo: noop,
      stopSpring: noop,
      setIsDragging: noop,
      setAnimatedPosition: noop,
      getCurrentPosition: () => 100,
      resisted: (value) => value,
      scrollBridge: {
        enabled: true,
        hasScrollableContent: true,
        y: 0,
        paneY: 100,
        paneMinY: 100,
        scrollStartY: -1,
        scrollLock: false,
        isParentDragging: false,
        drag: noop,
        release: noop,
        onParentDragging: () => noop,
        setParentDragging: noop,
      },
    })
  )
  const handlerRef = result.current.panGestureRef
  expect(result.current.gestureHandlerEnabled).toBe(true)
  expect(result.current.panGesture).toBeNull()
  expect(handlerRef.current).toBeNull()

  sheetGestures.enabled = false
  rerender()
  expect(result.current.gestureHandlerEnabled).toBe(false)
  expect(result.current.panGestureRef).toBe(handlerRef)
  expect(result.current.panGesture).toBeNull()
  expect(Pan).not.toHaveBeenCalled()
})
