import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('unstyled native tab labels and panel captions are hosted in Text', () => {
  const page = mount(
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="a">Plan</Tabs.Tab>
      </Tabs.List>
      <Tabs.Content value="a">
        <>Details {2}</>
      </Tabs.Content>
    </Tabs>
  )
  expect(page.getByText('Plan')).toBeTruthy()
  expect(page.getByText('Details 2')).toBeTruthy()
})
