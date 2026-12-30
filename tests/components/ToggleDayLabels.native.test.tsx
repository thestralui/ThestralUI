import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { render, fireEvent } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('iOS multi-select keeps distinct accessible names and hints on matching titles', () => {
  const scene = (fullNames: boolean, fallback?: string) => (
    <ThestralUIProvider config={config}>
      <ToggleGroup native type="multiple" width={160}>
        <ToggleGroup.Item
          value="tue"
          testID="tue"
          aria-label={fullNames ? 'Tuesday' : fallback}
          accessibilityHint={fullNames ? 'Morning only' : undefined}
        >
          T
        </ToggleGroup.Item>
        <ToggleGroup.Item
          value="thu"
          testID="thu"
          disabled={!fullNames}
          accessibilityLabel={fullNames ? 'Thursday' : fallback}
          accessibilityHint={fullNames ? 'Evening only' : undefined}
        >
          T
        </ToggleGroup.Item>
      </ToggleGroup>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  const names = () =>
    ['tue', 'thu'].map((id) => {
      const props = page.getByTestId(id).props
      return [props['aria-label'] ?? props.accessibilityLabel, props.accessibilityHint]
    })
  expect.soft(names()).toEqual([
    ['Tuesday', 'Morning only'],
    ['Thursday', 'Evening only'],
  ])
  expect(page.getAllByText('T')).toHaveLength(2)
  for (const fallback of ['', '  ', undefined]) {
    page.rerender(scene(false, fallback))
    expect(names()).toEqual([
      ['T', undefined],
      ['T', undefined],
    ])
  }
})

test.each([
  { 'aria-disabled': true } as const,
  { accessibilityState: { disabled: true } },
])('iOS multi-select skips an unavailable day until re-enabled with %o', (disabled) => {
  const change = vi.fn()
  const scene = (locked: boolean) => (
    <ThestralUIProvider config={config}>
      <ToggleGroup native type="multiple" onValueChange={change}>
        <ToggleGroup.Item value="wed" testID="wed" {...(locked && disabled)}>
          W
        </ToggleGroup.Item>
      </ToggleGroup>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  const day = () => page.getByTestId('wed')
  expect
    .soft(day().props['aria-disabled'] ?? day().props.accessibilityState?.disabled)
    .toBe(true)
  fireEvent.press(day())
  expect.soft(change).not.toHaveBeenCalled()
  page.rerender(scene(false))
  fireEvent.press(day())
  expect(change.mock.calls).toEqual([[['wed']]])
})
