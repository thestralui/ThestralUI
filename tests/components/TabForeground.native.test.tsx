import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Tabs } from 'thestralui'
import { style } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

const active = style({ color: 'red' })
test('text props and the active foreground reach the generated labels', () => {
  const page = mount(
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="a" activeStyle={active}>
          Active
        </Tabs.Tab>
        <Tabs.Tab value="b" color="blue" fontWeight="700">
          Idle
        </Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  const paint = (text: string) =>
    Object.assign({}, ...[page.getByText(text).props.style].flat(Infinity))
  expect(paint('Active').color).toBe('red')
  expect(paint('Idle')).toMatchObject({ color: 'blue', fontWeight: 700 })
})
