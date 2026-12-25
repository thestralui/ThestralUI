import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { Tabs } from 'thestralui'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('default selected tab stays distinguishable when no tab has focus', () => {
  const page = mount(
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="a" testID="active">
          Plan
        </Tabs.Tab>
        <Tabs.Tab value="b" testID="idle">
          Other
        </Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  const decoration = (id: string) => {
    const data = Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
    return [data.backgroundColor, data.borderBottomWidth, data.borderBottomColor]
  }
  expect(decoration('active')).not.toEqual(decoration('idle'))
})
