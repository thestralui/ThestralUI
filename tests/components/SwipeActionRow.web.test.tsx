import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { Text } from 'thestralui'
import { SwipeActionRow } from 'thestralui/swipe-action-row'
import { SwipeActionRow as DrawnRow } from 'thestralui/swipe-action-row/same-style'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

test('reveal, cancel, activate and recycle leave covered actions inaccessible', () => {
  const press = vi.fn()
  const open = vi.fn()
  const scene = (label: string) => (
    <ThestralUIProvider config={config}>
      <DrawnRow label={label} onOpen={open} action={{ title: 'Archive', onPress: press }}>
        <Text>{label}</Text>
      </DrawnRow>
    </ThestralUIProvider>
  )
  const view = render(scene('Train'))
  const toggle = view.getByRole('button', { name: 'Show actions for Train' })
  const archive = () => view.queryByRole('button', { name: 'Archive' })
  expect(archive()).toBeNull()
  fireEvent.click(toggle)
  expect(archive()).toBeVisible()
  fireEvent.keyDown(toggle, { key: 'Escape' })
  expect(toggle).toHaveFocus()
  expect(archive()).toBeNull()
  fireEvent.click(toggle)
  fireEvent.click(archive()!)
  expect(press).toHaveBeenCalledTimes(1)
  expect(open).not.toHaveBeenCalled()
  expect(archive()).toBeNull()
  fireEvent.click(toggle)
  view.rerender(scene('Flight'))
  expect(archive()).toBeNull()
  fireEvent.click(view.getByRole('button', { name: 'Flight' }))
  expect(open).toHaveBeenCalledTimes(1)
})

test('logical swipe only reveals, cancellation and vertical motion yield to scrolling', () => {
  const action = vi.fn()
  const view = render(
    <ThestralUIProvider config={config}>
      <SwipeActionRow
        direction="rtl"
        label="رسالة"
        testID="row"
        action={{ title: 'Archive', onPress: action }}
      >
        <Text>رسالة</Text>
      </SwipeActionRow>
    </ThestralUIProvider>
  )
  const row = view.getByTestId('row-body')
  function swipe(dx: number, dy: number, cancel = false) {
    const sample = { pointerId: 1, button: 0, isPrimary: true, clientX: 0, clientY: 0 }
    fireEvent.pointerDown(row, sample)
    const next = { ...sample, clientX: dx, clientY: dy }
    fireEvent.pointerMove(row, next)
    if (cancel) fireEvent.pointerCancel(row, next)
    else fireEvent.pointerUp(row, next)
  }
  swipe(100, 0, true)
  swipe(60, 110)
  expect(view.queryByRole('button', { name: 'Archive' })).toBeNull()
  swipe(120, 0)
  expect(view.getByRole('button', { name: 'Archive' })).toBeVisible()
  expect(action).not.toHaveBeenCalled()
  fireEvent.pointerDown(view.container, { pointerId: 2 })
  expect(view.queryByRole('button', { name: 'Archive' })).toBeNull()
})

test('system fallback is bypassed when locked and read-only navigation remains available', () => {
  const fallback = vi.fn(() => <Text>Custom</Text>)
  const open = vi.fn()
  const scene = (disabled = false, readOnly = false) => (
    <ThestralUIProvider config={config}>
      <SwipeActionRow
        native="web"
        label="Mail"
        action={{ title: 'Archive', onPress: vi.fn() }}
        fallback={fallback}
        onOpen={open}
        disabled={disabled}
        readOnly={readOnly}
      >
        <Text>Mail</Text>
      </SwipeActionRow>
    </ThestralUIProvider>
  )
  const view = render(scene())
  expect(view.getByText('Custom')).toBeVisible()
  view.rerender(scene(false, true))
  fireEvent.click(view.getByRole('button', { name: 'Mail' }))
  expect(open).toHaveBeenCalledTimes(1)
  view.rerender(scene(true))
  expect(view.queryByRole('button')).toBeNull()
  expect(fallback).toHaveBeenCalledTimes(1)
})
