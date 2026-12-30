import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { render, fireEvent, act } from '@testing-library/react-native'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test.each([true, false])(
  'iOS multi-select combines rapid edits when controlled is %s',
  (controlled) => {
    const change = vi.fn()
    const page = mount(
      <ToggleGroup
        native
        type="multiple"
        value={controlled ? [] : undefined}
        onValueChange={change}
      >
        <ToggleGroup.Item testID="mon" value="mon">
          M
        </ToggleGroup.Item>
        <ToggleGroup.Item testID="tue" value="tue">
          T
        </ToggleGroup.Item>
      </ToggleGroup>
    )
    act(() => {
      fireEvent.press(page.getByTestId('mon'))
      fireEvent.press(page.getByTestId('tue'))
      fireEvent.press(page.getByTestId('mon'))
    })
    expect(change.mock.calls).toEqual([[['mon']], [['mon', 'tue']], [['tue']]])
  }
)

test('a rejected iOS multi-select edit is discarded before the next activation', async () => {
  const change = vi.fn()
  const page = mount(
    <ToggleGroup native type="multiple" value={['tue']} onValueChange={change}>
      <ToggleGroup.Item testID="mon" value="mon">
        M
      </ToggleGroup.Item>
      <ToggleGroup.Item testID="tue" value="tue">
        T
      </ToggleGroup.Item>
    </ToggleGroup>
  )
  fireEvent.press(page.getByTestId('mon'))
  await Promise.resolve()
  fireEvent.press(page.getByTestId('tue'))
  expect(change.mock.calls).toEqual([[['tue', 'mon']], [[]]])
})
