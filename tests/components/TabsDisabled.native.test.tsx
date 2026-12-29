import { render, fireEvent } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { Tabs } from 'thestralui'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

test('false on a single tab cannot unlock a disabled list', () => {
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Tabs defaultValue="a" onValueChange={change}>
        <Tabs.List disabled>
          <Tabs.Tab value="a">
            <Text>A</Text>
          </Tabs.Tab>
          <Tabs.Tab value="b" disabled={false} testID="toggle">
            <Text>B</Text>
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>
  )
  const tab = page.getByTestId('toggle')
  expect(tab.props.accessibilityState?.disabled ?? tab.props['aria-disabled']).toBe(true)
  fireEvent.press(tab)
  expect(change).not.toHaveBeenCalled()
})
