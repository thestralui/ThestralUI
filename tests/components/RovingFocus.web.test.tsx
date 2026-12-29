import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { act, fireEvent, render } from '@testing-library/react'
import { useLayoutEffect, useRef } from 'react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('focus entering a newly mounted toggle group reaches its first item', () => {
  let firstFocus: Element | null = null
  function FocusOnMount() {
    const root = useRef<HTMLDivElement>(null)
    useLayoutEffect(() => {
      root.current!.querySelector<HTMLElement>('[role="group"]')!.focus()
      firstFocus = document.activeElement
    }, [])

    return (
      <div ref={root}>
        <ToggleGroup type="single" aria-label="Alignment">
          <ToggleGroup.Item value="left" aria-label="Left" />
          <ToggleGroup.Item value="right" aria-label="Right" />
        </ToggleGroup>
      </div>
    )
  }

  const { getByRole } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <FocusOnMount />
    </ThestralUIProvider>
  )
  expect(firstFocus).toBe(getByRole('button', { name: 'Left' }))
})

// Playwright's Firefox dispatches keys from script, so no microtask checkpoint
// runs between keydown and the browser's focus move. A raw dispatch from the
// test reproduces that: the group must leave the tab order synchronously, or
// Shift+Tab lands on the group and is redirected back into it.
test('Shift+Tab takes the roving group out of the tab order before focus moves', () => {
  const { getByRole } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <RadioGroup defaultValue="one" aria-label="Choice">
        <RadioGroup.Item value="one" aria-label="One" />
        <RadioGroup.Item value="two" aria-label="Two" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  const one = getByRole('radio', { name: 'One' })
  const group = getByRole('radiogroup').parentElement!
  act(() => one.focus())
  expect(group).toHaveAttribute('tabindex', '0')

  const actEnvironment = (globalThis as any).IS_REACT_ACT_ENVIRONMENT
  ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = false
  try {
    one.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true })
    )
    expect(group).toHaveAttribute('tabindex', '-1')
  } finally {
    ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = actEnvironment
  }
})

// arrow keys move focus from a timer. under load that timer can run after the
// user has already tabbed out of the group, and focus must not jump back into it
// (accessibility test T-23 flaked this way in Chromium).
test('a late arrow-key move does not pull focus back after it left the group', async () => {
  const { getByRole } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <RadioGroup defaultValue="one" aria-label="Choice">
        <RadioGroup.Item value="one" aria-label="One" />
        <RadioGroup.Item value="two" aria-label="Two" />
      </RadioGroup>
      <button type="button">After</button>
    </ThestralUIProvider>
  )
  const one = getByRole('radio', { name: 'One' })
  const after = getByRole('button', { name: 'After' })
  act(() => one.focus())
  act(() => {
    fireEvent.keyDown(one, { key: 'ArrowDown' })
    after.focus()
  })
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 20)
    })
  })
  expect(after).toHaveFocus()
})

test('single-choice toggle buttons announce which choice is pressed', () => {
  const { getByRole } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ToggleGroup type="single" defaultValue="map">
        <ToggleGroup.Item value="map">Map</ToggleGroup.Item>
        <ToggleGroup.Item value="list">List</ToggleGroup.Item>
      </ToggleGroup>
    </ThestralUIProvider>
  )
  const map = getByRole('button', { name: 'Map' })
  const list = getByRole('button', { name: 'List' })
  expect(map).toHaveAttribute('aria-pressed', 'true')
  expect(list).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(list)
  expect(map).toHaveAttribute('aria-pressed', 'false')
  expect(list).toHaveAttribute('aria-pressed', 'true')
})
