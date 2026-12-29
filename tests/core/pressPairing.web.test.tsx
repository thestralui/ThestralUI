import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { Activity } from 'react'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

// press in and press out listen to touch and mouse alike. a touch screen tap
// fires touchstart and touchend, then the browser's compatibility mousedown and
// mouseup for the same tap: those must not press a second time.
function renderPressable(onLongPress?: () => void) {
  const onPressIn = vi.fn()
  const onPressOut = vi.fn()
  const onPress = vi.fn()
  const { getByTestId, unmount } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View
        testID="pressable"
        onLongPress={onLongPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={onPress}
      />
    </ThestralUIProvider>
  )
  return { node: getByTestId('pressable'), unmount, onPressIn, onPressOut, onPress }
}

function mouseAt(type: 'mousedown' | 'mouseup', timeStamp: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'timeStamp', { value: timeStamp })
  return event
}

function touchAt(type: 'touchstart' | 'touchend', timeStamp: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'timeStamp', { value: timeStamp })
  return event
}

describe('web press pairing', () => {
  test('a hover-only stack receives enter and leave without press handlers', () => {
    const enter = vi.fn()
    const leave = vi.fn()
    const { getByTestId } = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View testID="hover" onHoverIn={enter} onHoverOut={leave} />
      </ThestralUIProvider>
    )
    const node = getByTestId('hover')
    fireEvent.mouseEnter(node)
    fireEvent.mouseLeave(node)
    expect(enter).toHaveBeenCalledTimes(1)
    expect(leave).toHaveBeenCalledTimes(1)
  })

  test('a keyboard-focused inline host matches focus and focus-visible together', async () => {
    const { getByTestId } = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View
          testID="focus"
          tabIndex={0}
          disableClassName
          opacity="1 focus:0.8"
          backgroundColor="#112233 focus-visible:#556677"
        />
      </ThestralUIProvider>
    )
    const node = getByTestId('focus')
    await waitFor(() => expect(node.style.opacity).toBe('1'))
    fireEvent.keyDown(document, { key: 'Tab' })
    fireEvent.focus(node)
    expect(node.style.opacity).toBe('0.8')
    expect(node.style.backgroundColor).toBe('#556677')
    fireEvent.blur(node)
    expect(node.style.opacity).toBe('1')
    expect(node.style.backgroundColor).toBe('#112233')
  })

  test('a short tap and a held press each activate one action', () => {
    vi.useFakeTimers()
    try {
      const onLongPress = vi.fn()
      const { node, onPress, onPressOut } = renderPressable(onLongPress)
      fireEvent.mouseDown(node)
      vi.advanceTimersByTime(100)
      fireEvent.mouseUp(node)
      fireEvent.click(node, { detail: 1 })
      expect(onPress).toHaveBeenCalledTimes(1)
      expect(onLongPress).not.toHaveBeenCalled()

      fireEvent.mouseDown(node)
      vi.advanceTimersByTime(600)
      expect(onLongPress).toHaveBeenCalledTimes(1)
      fireEvent.mouseUp(node)
      fireEvent.click(node, { detail: 1 })
      expect(onPressOut).toHaveBeenCalledTimes(2)
      expect(onPress).toHaveBeenCalledTimes(1)
      fireEvent.click(node, { detail: 0 })
      expect(onPress).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })

  test('reusing a row with a stable host cannot redirect a hold to a new record', () => {
    vi.useFakeTimers()
    try {
      const first = vi.fn()
      const second = vi.fn()
      const row = (handler: () => void) => (
        <ThestralUIProvider config={config}>
          <View role="button" onLongPress={handler} />
        </ThestralUIProvider>
      )
      const view = render(row(first))
      const host = view.getByRole('button')
      fireEvent.mouseDown(host)
      view.rerender(row(second))
      expect(view.getByRole('button')).toBe(host)
      vi.advanceTimersByTime(600)
      expect(first).toHaveBeenCalledOnce()
      expect(second).not.toHaveBeenCalled()
      fireEvent.mouseUp(host)
      fireEvent.mouseDown(host)
      vi.advanceTimersByTime(600)
      expect(second).toHaveBeenCalledOnce()
    } finally {
      vi.useRealTimers()
    }
  })

  test('leaving, touch cancellation and unmount discard a pending hold', () => {
    vi.useFakeTimers()
    try {
      const onLongPress = vi.fn()
      const { node, onPress, onPressOut, unmount } = renderPressable(onLongPress)
      fireEvent.mouseDown(node)
      fireEvent.mouseLeave(node)
      fireEvent.mouseUp(document.body)
      expect(onPressOut).toHaveBeenCalledTimes(1)
      fireEvent.touchStart(node)
      fireEvent.touchCancel(node)
      expect(onPressOut).toHaveBeenCalledTimes(2)
      fireEvent.touchStart(node)
      unmount()
      vi.advanceTimersByTime(600)
      expect(onLongPress).not.toHaveBeenCalled()
      expect(onPress).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  test('a drag from an inner action onto its outer row activates neither', () => {
    const row = vi.fn()
    const inner = vi.fn()
    const { getByTestId } = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View testID="row" role="button" onPress={row}>
          <View testID="save" role="button" onPress={inner} />
        </View>
      </ThestralUIProvider>
    )
    const outer = getByTestId('row')
    const save = getByTestId('save')
    fireEvent.mouseDown(save)
    fireEvent.mouseOut(save, { relatedTarget: outer })
    fireEvent.mouseUp(outer)
    fireEvent.click(outer, { detail: 1 })
    expect(row).not.toHaveBeenCalled()
    expect(inner).not.toHaveBeenCalled()
    fireEvent.mouseDown(outer)
    fireEvent.mouseUp(outer)
    fireEvent.click(outer, { detail: 1 })
    expect(row).toHaveBeenCalledTimes(1)
  })

  test('a second finger lifting cannot finish the first finger’s hold', () => {
    vi.useFakeTimers()
    try {
      const held = vi.fn()
      const { node, onPressOut } = renderPressable(held)
      const first = { identifier: 2, target: node }
      const second = { identifier: 6, target: node }
      fireEvent.touchStart(node, { changedTouches: [first], touches: [first] })
      fireEvent.touchStart(node, { changedTouches: [second], touches: [first, second] })
      fireEvent.touchEnd(node, { changedTouches: [second], touches: [first] })
      expect(onPressOut).not.toHaveBeenCalled()
      vi.advanceTimersByTime(600)
      expect(held).toHaveBeenCalledTimes(1)
      fireEvent.touchEnd(node, { changedTouches: [first], touches: [] })
      expect(onPressOut).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  test('window blur, a removed handler and Activity hide revoke scheduled holds', () => {
    vi.useFakeTimers()
    try {
      const longPress = vi.fn()
      const press = vi.fn()
      const tree = (mode: 'hidden' | 'visible', held?: () => void) => (
        <ThestralUIProvider config={config} defaultTheme="light">
          <Activity mode={mode}>
            <View testID="hold" role="button" onLongPress={held} onPress={press} />
          </Activity>
        </ThestralUIProvider>
      )
      const { getByTestId, rerender } = render(tree('visible', longPress))
      const node = getByTestId('hold')
      fireEvent.mouseDown(node)
      fireEvent(window, new Event('blur'))
      vi.advanceTimersByTime(600)
      expect(longPress).not.toHaveBeenCalled()
      fireEvent.mouseDown(node)
      rerender(tree('visible'))
      vi.advanceTimersByTime(600)
      expect(longPress).not.toHaveBeenCalled()
      fireEvent.mouseUp(node)
      rerender(tree('visible', longPress))
      fireEvent.mouseDown(node)
      rerender(tree('hidden', longPress))
      vi.advanceTimersByTime(600)
      expect(longPress).not.toHaveBeenCalled()
      rerender(tree('visible', longPress))
      fireEvent.click(node, { detail: 0 })
      expect(press).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  test('a tap presses once although the browser echoes it as mouse events', () => {
    const { node, onPressIn, onPressOut, onPress } = renderPressable()

    fireEvent(node, touchAt('touchstart', 100))
    fireEvent(node, touchAt('touchend', 180))
    fireEvent(node, mouseAt('mousedown', 190))
    fireEvent(node, mouseAt('mouseup', 191))
    fireEvent.click(node)

    expect(onPressIn).toHaveBeenCalledTimes(1)
    expect(onPressOut).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('a mouse press long after a touch still presses', () => {
    const { node, onPressIn, onPressOut } = renderPressable()

    fireEvent(node, touchAt('touchstart', 1_000))
    fireEvent(node, touchAt('touchend', 1_080))
    fireEvent(node, mouseAt('mousedown', 5_000))
    fireEvent(node, mouseAt('mouseup', 5_090))

    expect(onPressIn).toHaveBeenCalledTimes(2)
    expect(onPressOut).toHaveBeenCalledTimes(2)
  })
})

test('a false ARIA string allows activation while true blocks it', () => {
  const press = vi.fn()
  const scene = (disabled: 'true' | 'false') => {
    // DOM attributes from JavaScript callers need not be booleans.
    const attributes: Record<string, string> = { 'aria-disabled': disabled }
    return (
      <ThestralUIProvider config={config}>
        <View testID="aria-control" {...attributes} onPress={press} />
      </ThestralUIProvider>
    )
  }
  const view = render(scene('false'))
  fireEvent.click(view.getByTestId('aria-control'))
  expect(press).toHaveBeenCalledOnce()
  view.rerender(scene('true'))
  fireEvent.click(view.getByTestId('aria-control'))
  expect(press).toHaveBeenCalledOnce()
})
