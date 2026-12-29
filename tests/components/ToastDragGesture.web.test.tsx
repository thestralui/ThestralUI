import './configure'
import { act, renderHook } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { useAnimatedDragGesture } from '@thestralui/ui/behaviors/gestures/use-animated-drag-gesture'

const pointer = (target: HTMLElement, init: Record<string, number>) =>
  ({
    pointerId: 1,
    button: -1,
    buttons: 1,
    clientX: 0,
    clientY: 0,
    target,
    currentTarget: target,
    ...init,
  }) as any

// WebKit reports releasing the secondary button mid-drag as a pointerup with
// button 2 while the primary button is still held. That is not the end of the
// drag, so it must not dismiss the toast.
test('releasing a secondary button mid-drag does not dismiss the toast', () => {
  const onDismiss = vi.fn()
  const onCancel = vi.fn()
  const { result } = renderHook(() =>
    useAnimatedDragGesture({
      direction: 'right',
      threshold: 20,
      onDragMove: () => {},
      onDismiss,
      onCancel,
    })
  )
  const el = document.createElement('div')
  el.setPointerCapture = () => {}
  el.releasePointerCapture = () => {}
  const handlers = () => result.current.gestureHandlers

  act(() => handlers().onPointerDown(pointer(el, { button: 0, clientX: 100 })))
  act(() => handlers().onPointerMove(pointer(el, { clientX: 140 })))
  act(() => handlers().onPointerUp(pointer(el, { button: 2, buttons: 1, clientX: 140 })))
  expect(onDismiss).not.toHaveBeenCalled()

  // the primary release still ends the drag as a swipe
  act(() => handlers().onPointerUp(pointer(el, { button: 0, buttons: 0, clientX: 140 })))
  expect(onDismiss).toHaveBeenCalledWith('right', expect.any(Number))
})
