import { render, fireEvent } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { Collapsible } from '@thestralui/ui/components/data-display/collapsible/index'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

test('false on the trigger cannot unlock a disabled disclosure', () => {
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Collapsible disabled onOpenChange={change}>
        <Collapsible.Trigger disabled={false} testID="toggle">
          <Text>Details</Text>
        </Collapsible.Trigger>
      </Collapsible>
    </ThestralUIProvider>
  )
  const trigger = page.getByTestId('toggle')
  expect(
    trigger.props.accessibilityState?.disabled ?? trigger.props['aria-disabled']
  ).toBe(true)
  fireEvent.press(trigger)
  expect(change).not.toHaveBeenCalled()
})
