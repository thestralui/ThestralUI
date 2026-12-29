import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { MessageProvider, ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { fireEvent, render, waitFor } from '@testing-library/react'
import React from 'react'
import { describe, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('a multi-select uses the catalog separator unless the value supplies its own', () => {
  const values = (separator?: string) => (
    <Select multiple defaultValue={['東京', '京都']}>
      <Select.Trigger>
        <Select.Value separator={separator} />
      </Select.Trigger>
    </Select>
  )
  const translated = (separator?: string) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <MessageProvider messages={{ 'select.valueSeparator': '、' }}>
        {values(separator)}
      </MessageProvider>
    </ThestralUIProvider>
  )
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {values()}
    </ThestralUIProvider>
  )
  expect(view.getByRole('combobox').textContent).toBe('東京, 京都')
  view.rerender(translated())
  expect(view.getByRole('combobox').textContent).toBe('東京、京都')
  view.rerender(translated(' / '))
  expect(view.getByRole('combobox').textContent).toBe('東京 / 京都')
})

// an adapted trigger opens on a touch's release and on a mouse's press. a
// touch that opened on touchstart mounted the sheet overlay under the finger,
// and the same tap's click then landed on it and closed the sheet again.
function renderAdaptedSelect(viewportId?: string) {
  const { getByRole } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Select defaultValue="a">
        <Select.Trigger aria-label="pick">
          <Select.Value placeholder="pick" />
        </Select.Trigger>
        <Select.Adapt when>
          <Sheet modal>
            <Sheet.Container>
              <Select.Adapt.Contents />
            </Sheet.Container>
          </Sheet>
        </Select.Adapt>
        <Select.Content>
          <Select.Viewport id={viewportId}>
            <Select.Item value="a">
              <Select.ItemText>A</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
    </ThestralUIProvider>
  )
  return getByRole('combobox')
}

// explicit timestamps: a mouse event within a second of a touch is the
// browser's compatibility echo of that touch, so each case keeps its own clock.
function at<E extends Event>(event: E, timeStamp: number) {
  Object.defineProperty(event, 'timeStamp', { value: timeStamp })
  return event
}

const touch = (type: 'touchstart' | 'touchend', timeStamp: number) =>
  at(new Event(type, { bubbles: true, cancelable: true }), timeStamp)

const mouse = (type: 'mousedown' | 'mouseup', timeStamp: number) =>
  at(new MouseEvent(type, { bubbles: true, cancelable: true }), timeStamp)

describe('adapted Select trigger', () => {
  test.each([undefined, 'available-options'])(
    'references its open listbox with viewport id %s',
    (viewportId) => {
      const trigger = renderAdaptedSelect(viewportId)
      expect(trigger.hasAttribute('aria-controls')).toBe(false)
      fireEvent(trigger, mouse('mousedown', 10_000))
      const controls = trigger.getAttribute('aria-controls')
      expect(controls).toBeTruthy()
      if (viewportId) expect(controls).toBe(viewportId)
      expect(document.getElementById(controls!)?.getAttribute('role')).toBe('listbox')
    }
  )

  test('a touch opens on release, not on touchstart', () => {
    const trigger = renderAdaptedSelect()

    fireEvent(trigger, touch('touchstart', 100))
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    fireEvent(trigger, touch('touchend', 180))
    fireEvent(trigger, mouse('mousedown', 190))
    fireEvent(trigger, mouse('mouseup', 191))
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })

  test('a mouse opens on press', () => {
    const trigger = renderAdaptedSelect()

    fireEvent(trigger, mouse('mousedown', 10_000))
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    fireEvent(trigger, mouse('mouseup', 10_090))
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })
})

test('a disabled trigger is a disabled native button outside the tab order', () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Select defaultValue="東京">
        <Select.Trigger disabled aria-label="都市">
          <Select.Value />
        </Select.Trigger>
      </Select>
    </ThestralUIProvider>
  )
  const trigger = view.getByRole('combobox', { name: '都市' })
  expect(trigger).toBeDisabled()
  expect(trigger.tabIndex).toBe(-1)
})

test('an adapted list opens on ArrowDown and Home and End focus available options', async () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Select>
        <Select.Trigger aria-label="City" />
        <Select.Adapt when>
          <Sheet modal>
            <Sheet.Container>
              <Select.Adapt.Contents />
            </Sheet.Container>
          </Sheet>
        </Select.Adapt>
        <Select.Content>
          <Select.Viewport>
            <Select.Item disabled value="a">
              A
            </Select.Item>
            <Select.Item value="b" testID="first">
              B
            </Select.Item>
            <Select.Item value="c" testID="last">
              C
            </Select.Item>
            <Select.Item disabled value="d">
              D
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
    </ThestralUIProvider>
  )
  const trigger = page.getByRole('combobox')
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const first = page.getByTestId('first')
  const last = page.getByTestId('last')
  fireEvent.keyDown(first, { key: 'End' })
  await waitFor(() => expect(last).toHaveFocus())
  fireEvent.keyDown(last, { key: 'Home' })
  await waitFor(() => expect(first).toHaveFocus())
})
