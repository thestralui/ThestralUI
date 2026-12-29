import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { render, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a late indicator subscriber receives the selected tab’s current rectangle', () => {
  const interaction = vi.fn()
  const scene = (listen: boolean) => (
    <ThestralUIProvider config={config}>
      <Tabs defaultValue="a">
        <Tabs.List>
          <Tabs.Tab
            value="a"
            testID="choice"
            onInteraction={listen ? interaction : undefined}
          />
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>
  )
  const page = render(scene(false)),
    layout = { x: 4, y: 7, width: 80, height: 45 }
  act(() => page.getByTestId('choice').props.onLayout({ nativeEvent: { layout } }))
  page.rerender(scene(true))
  expect(interaction).toHaveBeenCalledWith('select', layout)
})
test('drawn native tabs keep focus and blur callbacks', () => {
  const focus = vi.fn(),
    blur = vi.fn()
  const page = mount(
    <Tabs>
      <Tabs.List>
        <Tabs.Tab value="a" testID="tab" onFocus={focus} onBlur={blur} />
      </Tabs.List>
    </Tabs>
  )
  const events = page.getByTestId('tab').props
  act(() => {
    events.onFocus?.({})
    events.onBlur?.({})
  })
  expect(focus).toHaveBeenCalledOnce()
  expect(blur).toHaveBeenCalledOnce()
})

test('focus before measurement reaches the indicator once the tab is laid out', () => {
  const interaction = vi.fn()
  const page = mount(
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="b" testID="tab" onInteraction={interaction} />
      </Tabs.List>
    </Tabs>
  )
  const tab = page.getByTestId('tab')
  const layout = { x: 10, y: 0, width: 100, height: 40 }
  act(() => tab.props.onFocus({}))
  act(() => tab.props.onLayout({ nativeEvent: { layout } }))
  expect(interaction.mock.calls).toEqual([['focus', layout]])
  act(() => tab.props.onBlur({}))
  page.unmount()
  expect(interaction.mock.calls).toEqual([
    ['focus', layout],
    ['focus', null],
  ])
})

test('removing a focused tab clears the indicator without a blur event', () => {
  const interaction = vi.fn()
  const page = mount(
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="b" testID="tab" onInteraction={interaction} />
      </Tabs.List>
    </Tabs>
  )
  const tab = page.getByTestId('tab')
  const layout = { x: 10, y: 0, width: 100, height: 40 }
  act(() => tab.props.onLayout({ nativeEvent: { layout } }))
  act(() => tab.props.onFocus({}))
  page.unmount()
  expect(interaction.mock.calls).toEqual([
    ['focus', layout],
    ['focus', null],
  ])
})

test('a wrapped tab reports its position relative to the list without changing onLayout', () => {
  const interaction = vi.fn()
  const onLayout = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <Tabs defaultValue="a">
        <Tabs.List testID="list">
          <View left={54} top={12}>
            <Tabs.Tab
              value="a"
              testID="choice"
              onLayout={onLayout}
              onInteraction={interaction}
            />
          </View>
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>,
    {
      createNodeMock(node) {
        const id = (node.props as { testID?: string }).testID
        if (id === 'list')
          return {
            getBoundingClientRect: () => ({ x: 40, y: 70, width: 260, height: 80 }),
          }
        if (id === 'choice')
          return {
            getBoundingClientRect: () => ({ x: 100, y: 85, width: 60, height: 42 }),
          }
        return null
      },
    }
  )
  const layout = { x: 6, y: 3, width: 60, height: 42 }
  act(() => page.getByTestId('choice').props.onLayout({ nativeEvent: { layout } }))
  expect(onLayout).toHaveBeenCalledWith({ nativeEvent: { layout } })
  expect(interaction.mock.calls).toEqual([['select', { ...layout, x: 60, y: 15 }]])
})

test('a transformed tab updates its visible bounds without a second layout event', () => {
  const interaction = vi.fn()
  const scene = (offset: number) => (
    <ThestralUIProvider config={config}>
      <Tabs defaultValue="a">
        <Tabs.List testID="list">
          <Tabs.Tab value="a" testID="choice" x={offset} onInteraction={interaction} />
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>
  )
  let offset = 24
  const page = render(scene(offset), {
    createNodeMock(node) {
      const id = (node.props as { testID?: string }).testID
      if (id === 'list')
        return { getBoundingClientRect: () => ({ x: 40, y: 70, width: 260, height: 80 }) }
      if (id === 'choice')
        return {
          getBoundingClientRect: () => ({ x: 46 + offset, y: 73, width: 60, height: 42 }),
        }
      return null
    },
  })
  const layout = { x: 6, y: 3, width: 60, height: 42 }
  act(() => page.getByTestId('choice').props.onLayout({ nativeEvent: { layout } }))
  expect(interaction.mock.calls).toEqual([['select', { ...layout, x: 30 }]])
  offset = 40
  page.rerender(scene(offset))
  expect(interaction.mock.calls).toEqual([
    ['select', { ...layout, x: 30 }],
    ['select', { ...layout, x: 46 }],
  ])
})
