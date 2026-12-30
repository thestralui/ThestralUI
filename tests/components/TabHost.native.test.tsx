import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { Text, View } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test.each(['slot', 'render'])(
  'a custom %s tab-list host keeps the connected group context',
  (kind) => {
    const triggers = (
      <>
        <Tabs.Tab value="a" testID="first">
          <Text>A</Text>
        </Tabs.Tab>
        <Tabs.Tab value="b" testID="last">
          <Text>B</Text>
        </Tabs.Tab>
      </>
    )
    const page = mount(
      <Tabs defaultValue="a">
        {kind === 'slot' ? (
          <Tabs.List asChild>
            <View testID="strip">{triggers}</View>
          </Tabs.List>
        ) : (
          <Tabs.List render={<View testID="strip" />}>{triggers}</Tabs.List>
        )}
      </Tabs>
    )
    expect(page.getByTestId('strip')).toBeTruthy()
    expect(page.getByTestId('first').props['aria-selected']).toBe(true)
    expect(page.getByTestId('last').props['aria-selected']).toBe(false)
  }
)
