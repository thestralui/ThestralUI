import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Tabs } from 'thestralui'
import { Text, View } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a native trigger can wrap explicit text and a fixed adornment without clipping the text', () => {
  const page = mount(
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="a" width={90} testID="tab">
          <View width={32} />
          <Text testID="label">Museum tours with a guide</Text>
        </Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  const style = (id: string) =>
    Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
  expect(style('tab').flexWrap).toBe('wrap')
  expect(style('label').flexShrink).toBe(1)
  expect(style('label').maxWidth).toBe('100%')
})
