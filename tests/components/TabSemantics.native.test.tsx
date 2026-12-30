import { cleanup, render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  makeTriggerId,
  useTabContent,
} from '@thestralui/ui/components/navigation/tabs/tabs.headless'
import { Tabs } from 'thestralui'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(defaultConfig)
afterEach(cleanup)

const style = (node: { props: { style?: unknown } }) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test('a force-mounted panel stays mounted but hidden until selected', () => {
  const { shouldMount, contentProps } = useTabContent({
    baseId: 'base',
    value: 'other',
    selectedValue: 'current',
    forceMount: true,
  })
  expect(shouldMount).toBe(true)
  expect(contentProps.hidden).toBe(true)
  const pane = (value: string) => (
    <ThestralUIProvider config={config}>
      <Tabs value={value}>
        <Tabs.Content value="other" testID="pane" forceMount />
      </Tabs>
    </ThestralUIProvider>
  )
  const page = render(pane('current'))
  const panel = page.getByTestId('pane', { includeHiddenElements: true })
  expect(style(panel).display).toBe('none')
  expect(page.queryByTestId('pane')).toBeNull()
  page.rerender(pane('other'))
  expect(page.getByTestId('pane')).toBe(panel)
  expect(style(panel).display).not.toBe('none')
})

test('a disabled strip uses the same disabled skin as individual disabled tabs', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Tabs>
        <Tabs.List disabled>
          <Tabs.Tab value="a" testID="inherited">
            A
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.List>
          <Tabs.Tab value="b" disabled testID="explicit">
            B
          </Tabs.Tab>
          <Tabs.Tab value="c" testID="active">
            C
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>
  )
  const paint = (id: string) => style(page.getByTestId(id)).backgroundColor
  expect(paint('explicit')).not.toEqual(paint('active'))
  expect(paint('inherited')).toEqual(paint('explicit'))
})

test('a tab label with a comma is a single native ID reference', () => {
  const { contentProps } = useTabContent({
    baseId: 't',
    value: 'a,b',
    selectedValue: 'a,b',
  })
  expect(contentProps['aria-labelledby'].split(',')).toEqual([makeTriggerId('t', 'a,b')])
  expect(makeTriggerId('t', 'a,b')).not.toBe(makeTriggerId('t', 'a%2Cb'))
})
