import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))

test.each([false, true])(
  'removing the selected uncontrolled tab opens the next enabled panel (native %s)',
  (system) => {
    const changed = vi.fn()
    const scene = (first: boolean) => (
      <ThestralUIProvider config={config}>
        <Tabs native={system} defaultValue="a" onValueChange={changed}>
          <Tabs.List>
            {first && <Tabs.Tab value="a">A</Tabs.Tab>}
            <Tabs.Tab disabled value="b">
              B
            </Tabs.Tab>
            <Tabs.Tab value="c">C</Tabs.Tab>
          </Tabs.List>
          <Tabs.Content value="a" testID="old" />
          <Tabs.Content value="c" testID="new" />
        </Tabs>
      </ThestralUIProvider>
    )
    const page = render(scene(true))
    expect(page.getByTestId('old')).toBeTruthy()
    page.rerender(scene(false))
    expect(changed).toHaveBeenCalledExactlyOnceWith('c')
    expect(page.getByTestId('new')).toBeTruthy()
  }
)
test('a controlled owner keeps authority when its selected tab is removed', () => {
  const changed = vi.fn()
  const scene = (first: boolean) => (
    <ThestralUIProvider config={config}>
      <Tabs value="a" onValueChange={changed}>
        <Tabs.List>
          {first && <Tabs.Tab value="a" />}
          <Tabs.Tab value="c" />
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  page.rerender(scene(false))
  expect(changed).not.toHaveBeenCalled()
})
