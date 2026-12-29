import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Tabs } from 'thestralui'
import { defaultSizing, getVariableValue, getTokens } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI({
  ...getDefaultThestralUIConfig('native'),
  sizing: {
    ...defaultSizing,
    sizes: {
      ...defaultSizing.sizes,
      md: { ...defaultSizing.sizes.md, paddingInline: '1', fontSize: 'xl' },
    },
  },
})
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('tab padding and text follow the configured sizing recipe', () => {
  const page = mount(
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="a" testID="tab" size="md">
          Ticket
        </Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  const tab = Object.assign({}, ...[page.getByTestId('tab').props.style].flat(Infinity))
  const label = Object.assign(
    {},
    ...[page.getByText('Ticket').props.style].flat(Infinity)
  )
  expect(tab.paddingStart).toBe(getVariableValue(getTokens().space['1']))
  expect(tab.paddingEnd).toBe(getVariableValue(getTokens().space['1']))
  expect(label.fontSize).toBe(20)
})
