import { cleanup, fireEvent, render } from '@testing-library/react'
import { useTab } from '@thestralui/tabs-headless'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(cleanup)

test.each(['focus', 'keyDown', 'click'] as const)(
  'an earlier handler can cancel a headless tab %s',
  (kind) => {
    const onChange = vi.fn()
    function Trigger() {
      const { tabProps } = useTab({
        baseId: 'g',
        value: 'two',
        selectedValue: 'one',
        onChange,
      })
      const { onPress, onKeyDown, onFocus, ...props } = tabProps
      return (
        <button
          type="button"
          {...props}
          onClick={(event) => {
            event.preventDefault()
            onPress(event)
          }}
          onKeyDown={(event) => {
            event.preventDefault()
            onKeyDown?.(event)
          }}
          onFocus={(event) => {
            event.preventDefault()
            onFocus?.(event)
          }}
        >
          Two
        </button>
      )
    }
    const trigger = render(<Trigger />).getByRole('tab')
    fireEvent[kind](trigger, { key: 'Enter' })
    expect(onChange).not.toHaveBeenCalled()
  }
)
