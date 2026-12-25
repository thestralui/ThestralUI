import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect, vi } from 'vitest'
import { Tabs } from '@thestralui/tabs'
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
