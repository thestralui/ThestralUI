import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { ResizablePanes, type ResizablePanesProps } from 'thestralui/resizable-panes'
import { afterEach, expect, test, vi } from 'vitest'
import { paneRange } from '../../packages/ui/src/components/layout/resizable-panes/resizable-panes.model'
import { ControlProvider } from './controlFixture'

afterEach(cleanup)
const scene = (props: Partial<ResizablePanesProps>) => (
  <ControlProvider>
    <ResizablePanes
      first={<button type="button">Files</button>}
      second={<button type="button">Details</button>}
      label="Workspace"
      testID="panes"
      {...props}
    />
  </ControlProvider>
)

test('honors both pixel minima, suspends when cramped and restores the preference', () => {
  const preferred = 25
  expect(paneRange(600, 120, 130).clamp(preferred)).toBe(25)
  expect(paneRange(348, 120, 130).clamp(preferred)).toBe(40)
  expect(paneRange(348, 120, 130).clamp(100)).toBeCloseTo(56.66667)
  expect(paneRange(297, 120, 130).stacked).toBe(true)
  expect(paneRange(298, 120, 130).stacked).toBe(false)
  expect(paneRange(600, 120, 130).clamp(preferred)).toBe(25)
})

test('logical arrows and explicit sizing actions update one localized value', () => {
  const end = vi.fn()
  const view = render(
    scene({ direction: 'rtl', locale: 'ar-EG-u-nu-arab', onResizeEnd: end })
  )
  const handle = view.getByRole('separator', { name: 'Resize Workspace' })
  expect(handle).toHaveAttribute('aria-controls', view.getByTestId('panes-first').id)
  expect(handle).toHaveAttribute('aria-orientation', 'vertical')
  expect(view.queryByTestId('panes-less')).toBeNull()
  fireEvent.focus(handle)
  expect(view.getByTestId('panes-more')).toBeEnabled()
  fireEvent.keyDown(handle, { key: 'ArrowLeft' })
  expect(handle.getAttribute('aria-valuetext')).toContain('٥٥')
  fireEvent.click(view.getByRole('button', { name: 'Decrease first pane' }))
  expect(handle).toHaveAttribute('aria-valuenow', '50')
  fireEvent.keyDown(handle, { key: 'Home' })
  fireEvent.keyDown(handle, { key: 'End' })
  fireEvent.keyDown(handle, { key: 'Enter' })
  expect(end.mock.calls.flat()).toEqual([55, 50, 0, 100, 50])
  fireEvent.blur(handle)
  expect(view.queryByTestId('panes-more')).toBeNull()
})

test('vertical movement ignores RTL, a refusal leaves the panes unchanged and disabled keeps content usable', () => {
  const change = vi.fn()
  const end = vi.fn()
  const options = {
    direction: 'rtl',
    orientation: 'vertical',
    native: ['web'],
    value: 30,
    step: 10,
    onValueChange: change,
    onResizeEnd: end,
  } satisfies Partial<ResizablePanesProps>
  const view = render(scene(options))
  const handle = view.getByTestId('panes-handle')
  expect(handle).toHaveAttribute('aria-orientation', 'horizontal')
  fireEvent.keyDown(handle, { key: 'ArrowDown' })
  expect(change).toHaveBeenCalledExactlyOnceWith(40)
  expect(end).toHaveBeenCalledExactlyOnceWith(40)
  expect(handle).toHaveAttribute('aria-valuenow', '30')
  view.rerender(scene({ ...options, disabled: true }))
  fireEvent.mouseEnter(handle)
  expect(view.queryByTestId('panes-less')).toBeNull()
  fireEvent.keyDown(handle, { key: 'ArrowUp' })
  expect(change).toHaveBeenCalledTimes(1)
  expect(view.getByRole('button', { name: 'Files' })).toBeEnabled()
  expect(view.getByRole('button', { name: 'Details' })).toBeEnabled()
})
