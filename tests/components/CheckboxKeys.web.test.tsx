import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  useCheckbox,
  type CheckedState,
} from '@thestralui/ui/components/forms/checkbox/checkbox.headless'
import { useState } from 'react'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

function CustomCheckbox({ disabled }: { disabled?: boolean }) {
  const state = useState<CheckedState>(false)
  const { checkboxRef, checkboxProps } = useCheckbox({ disabled }, state, undefined)
  // Pressable hosts implement Enter themselves and do not consume web onKeyDown.
  return (
    <div
      role={checkboxProps.role}
      aria-checked={checkboxProps['aria-checked']}
      tabIndex={0}
      ref={checkboxRef}
      onClick={() => state[1]((previous) => !previous)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.click()
      }}
    />
  )
}

test('a non-button checkbox activates once with Space and ignores Enter', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <CustomCheckbox />
    </ThestralUIProvider>
  )
  const checkbox = page.getByRole('checkbox')
  fireEvent.keyDown(checkbox, { key: 'Enter' })
  fireEvent.keyUp(checkbox, { key: 'Enter' })
  expect(checkbox.getAttribute('aria-checked')).toBe('false')
  fireEvent.keyDown(checkbox, { key: ' ' })
  fireEvent.keyDown(checkbox, { key: ' ', repeat: true })
  fireEvent.keyUp(checkbox, { key: ' ' })
  expect(checkbox.getAttribute('aria-checked')).toBe('true')
})
