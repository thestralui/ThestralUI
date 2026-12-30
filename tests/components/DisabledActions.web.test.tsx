import { cleanup, fireEvent, render, act } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { ListItem } from 'thestralui'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { Tooltip, TooltipGroup } from '@thestralui/ui/components/overlays/tooltip/index'
import { useDelayGroupContext } from '../../packages/thestralui/src/setup/positioning/index'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('disabled list rows remove nested actions from keyboard navigation', () => {
  const view = mount(
    <ListItem disabled>
      <button type="button">Remove</button>
    </ListItem>
  )
  expect(view.getByText('Remove').closest('[inert]')).not.toBeNull()
})

test('accessibility-disabled toggles do not join roving focus', () => {
  const view = mount(
    <ToggleGroup type="single">
      <ToggleGroup.Item value="a" accessibilityState={{ disabled: true }}>
        One
      </ToggleGroup.Item>
      <ToggleGroup.Item value="b" aria-disabled>
        Two
      </ToggleGroup.Item>
    </ToggleGroup>
  )
  expect(view.container.querySelectorAll('button')).toHaveLength(2)
  for (const button of view.container.querySelectorAll('button'))
    expect(button.disabled).toBe(true)
})

test('accordion arrows pass over disabled links and hidden triggers', () => {
  const page = mount(
    <Accordion type="single" collapsible>
      <Accordion.Item value="a">
        <Accordion.Trigger>First</Accordion.Trigger>
      </Accordion.Item>
      <Accordion.Item value="b">
        <Accordion.Trigger asChild>
          <a aria-disabled href="#second">
            Second
          </a>
        </Accordion.Trigger>
      </Accordion.Item>
      <Accordion.Item value="c">
        <Accordion.Trigger disableClassName display="none">
          Third
        </Accordion.Trigger>
      </Accordion.Item>
      <Accordion.Item value="d">
        <Accordion.Trigger>Fourth</Accordion.Trigger>
      </Accordion.Item>
    </Accordion>
  )
  const first = page.getByText('First')
  act(() => first.focus())
  fireEvent.keyDown(first, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(page.getByText('Fourth'))
})

test('a trigger can cancel keyboard navigation before its accordion handles the key', () => {
  const page = mount(
    <Accordion type="single" collapsible>
      <Accordion.Item value="a">
        <Accordion.Trigger onKeyDown={(e) => e.preventDefault()}>First</Accordion.Trigger>
      </Accordion.Item>
      <Accordion.Item value="b">
        <Accordion.Trigger>Second</Accordion.Trigger>
      </Accordion.Item>
    </Accordion>
  )
  const first = page.getByText('First')
  act(() => first.focus())
  fireEvent.keyDown(first, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(first)
})

test('a controlled-closed tooltip never displaces the active member of a delay group', async () => {
  function Current() {
    const { currentId } = useDelayGroupContext()
    return <output>{currentId ?? 'idle'}</output>
  }
  vi.useFakeTimers()
  const page = mount(
    <TooltipGroup delay={100}>
      <Current />
      <Tooltip groupId="first">
        <Tooltip.Trigger asChild>
          <button type="button">First</button>
        </Tooltip.Trigger>
        <Tooltip.Content>Primary</Tooltip.Content>
      </Tooltip>
      <Tooltip open={false} groupId="second">
        <Tooltip.Trigger asChild>
          <button type="button">Second</button>
        </Tooltip.Trigger>
        <Tooltip.Content>Secondary</Tooltip.Content>
      </Tooltip>
    </TooltipGroup>
  )
  for (const button of page.getAllByRole('button')) {
    fireEvent.mouseEnter(button)
    fireEvent.mouseMove(button)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(130)
    })
    expect(page.getByRole('status').textContent).toBe('first')
  }
})
