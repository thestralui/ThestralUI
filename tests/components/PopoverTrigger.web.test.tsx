import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { act, fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('a trigger accepts children after an empty render and can still open the popover', () => {
  const onOpenChange = vi.fn()
  const trigger = (visible: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Popover onOpenChange={onOpenChange}>
        <Popover.Trigger asChild>
          {visible && <button type="button">Open</button>}
        </Popover.Trigger>
      </Popover>
    </ThestralUIProvider>
  )
  const view = render(trigger(false))
  expect(view.container.querySelector('button')).toBeNull()
  view.rerender(trigger(true))
  fireEvent.click(view.getByText('Open'))
  expect(onOpenChange.mock.calls[0][0]).toBe(true)
  view.rerender(trigger(false))
  expect(view.container.querySelector('button')).toBeNull()
})

// owner decision 2026-12-02 (stickIfOpen): a press on the trigger of a popover the
// hover opened keeps it open, and the next press closes it, whatever the engine's
// event timing
test('pressing the trigger of a hover-opened popover keeps it open until the next press', async () => {
  const onOpenChange = vi.fn()
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Popover hoverable={{ delay: 0 }} onOpenChange={onOpenChange}>
        <Popover.Trigger asChild>
          <button type="button">Open</button>
        </Popover.Trigger>
        <Popover.Content>
          <span>Content</span>
        </Popover.Content>
      </Popover>
    </ThestralUIProvider>
  )
  const trigger = view.getByText('Open')
  fireEvent.mouseEnter(trigger)
  fireEvent.mouseMove(trigger)
  await vi.waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(true, 'hover'))
  const calls = onOpenChange.mock.calls.length

  fireEvent.click(trigger)
  expect(onOpenChange.mock.calls.length).toBe(calls)
  expect(trigger).toHaveAttribute('aria-expanded', 'true')

  fireEvent.click(trigger)
  expect(onOpenChange).toHaveBeenLastCalledWith(false, 'press')
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

test.each([true, false])(
  'focus can leave an untrapped popover with disableDismissable=%s',
  async (locked) => {
    const onOpenChange = vi.fn()
    const view = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Popover open disableDismissable={locked} onOpenChange={onOpenChange}>
          <Popover.Trigger>Open</Popover.Trigger>
          <Popover.Content trapFocus={false}>
            <button type="button">Inside</button>
          </Popover.Content>
        </Popover>
        <button type="button">Outside</button>
      </ThestralUIProvider>
    )
    const inside = await view.findByText('Inside')
    const outside = view.getByText('Outside')
    act(() => inside.focus())
    expect(inside).toHaveFocus()
    act(() => outside.focus())
    expect(outside).toHaveFocus()
    if (locked) expect(onOpenChange).not.toHaveBeenCalled()
    else expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, 'press')
  }
)
