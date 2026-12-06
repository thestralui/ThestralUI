import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Select } from '@thestralui/select'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

function renderSelect(onActiveChange?: (value: string) => void) {
  // jsdom has no scrollIntoView, which the open effect calls
  Element.prototype.scrollIntoView ??= () => {}
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Select defaultValue="a" defaultOpen onActiveChange={onActiveChange}>
        <Select.Trigger aria-label="pick">
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport>
            {['a', 'b', 'c'].map((value) => (
              <Select.Item key={value} value={value} aria-label={value}>
                <Select.ItemText>{value}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select>
    </ThestralUIProvider>
  )
}

// a hover focuses its item inside the same event, so the active flip and the
// focus styles commit together. focusing a frame later (the emitter's rAF) made
// WebKit commit twice per hover and broke the Select render budget.
test('hovering an item focuses it within the same event', async () => {
  const view = renderSelect()
  const b = await view.findByRole('option', { name: 'b' })
  fireEvent.mouseMove(b, { clientX: 10, clientY: 20 })
  expect(b).toHaveFocus()
})

test('two arrow presses before a frame focus only the latest active item', async () => {
  const active: string[] = []
  const view = renderSelect((value) => active.push(value))
  const a = await view.findByRole('option', { name: 'a' })
  const b = view.getByRole('option', { name: 'b' })
  const c = view.getByRole('option', { name: 'c' })
  await waitFor(() => expect(a).toHaveFocus())

  active.length = 0
  const focusB = vi.fn()
  b.addEventListener('focus', focusB)
  fireEvent.keyDown(a, { key: 'ArrowDown' })
  fireEvent.keyDown(a, { key: 'ArrowDown' })

  await waitFor(() => expect(c).toHaveFocus())
  expect(focusB).not.toHaveBeenCalled()
  expect(active).toEqual(['b', 'c'])
})
