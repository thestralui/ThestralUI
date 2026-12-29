import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { Select as StyledSelect } from 'thestralui/select'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

// jsdom has no scrollIntoView, which the open effect calls
Element.prototype.scrollIntoView ??= () => {}

function renderSelect(onActiveChange?: (value: string) => void, size?: boolean) {
  // Exercise legacy JavaScript callers that still pass the removed size prop.
  const legacyViewportProps = { size }
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Select defaultValue="a" defaultOpen onActiveChange={onActiveChange}>
        <Select.Trigger aria-label="pick">
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport {...legacyViewportProps}>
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

test('the open listbox is named by the trigger', async () => {
  const view = renderSelect()
  expect(await view.findByRole('listbox')).toHaveAccessibleName('pick')
})

test('the viewport consumes boolean size before reaching the DOM', async () => {
  const error = vi.spyOn(console, 'error')
  try {
    const view = renderSelect(undefined, true)
    expect(await view.findByRole('listbox')).not.toHaveAttribute('size')
    expect(error.mock.calls.flat().join(' ')).not.toMatch(/\bsize\b/)
  } finally {
    error.mockRestore()
  }
})

test('an RTL trigger and its selected option leave space at inline start', async () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <StyledSelect dir="rtl" defaultValue="a" defaultOpen>
        <StyledSelect.Trigger>
          <StyledSelect.Value />
          <StyledSelect.Icon testID="chevron" />
        </StyledSelect.Trigger>
        <StyledSelect.Content>
          <StyledSelect.Viewport>
            <StyledSelect.Item value="a">
              <StyledSelect.ItemText>A</StyledSelect.ItemText>
              <StyledSelect.ItemIndicator testID="check" />
            </StyledSelect.Item>
          </StyledSelect.Viewport>
        </StyledSelect.Content>
      </StyledSelect>
    </ThestralUIProvider>
  )
  expect(await view.findByRole('listbox')).toHaveAttribute('dir', 'rtl')
  for (const id of ['chevron', 'check']) {
    const host = await view.findByTestId(id)
    expect(getComputedStyle(host).marginInlineStart).toBe('auto')
  }
})
