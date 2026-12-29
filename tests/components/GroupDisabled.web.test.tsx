import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import {
  useTab,
  useTabsList,
} from '@thestralui/ui/components/navigation/tabs/tabs.headless'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('a disabled headless list prevents keyboard activation through its tab', () => {
  const change = vi.fn()
  function Strip() {
    const {
      tabProps: { onPress, ...props },
    } = useTab({ baseId: 'set', value: 'b', onChange: change })
    return (
      <div {...useTabsList({ disabled: true }).listProps}>
        <button type="button" {...props} onClick={onPress}>
          B
        </button>
      </div>
    )
  }
  const page = render(<Strip />)
  const tab = page.getByRole('tab')
  fireEvent.keyDown(tab, { key: 'Enter' })
  fireEvent.click(tab)
  expect(change).not.toHaveBeenCalled()
})

test('aria-disabled tabs cannot be activated by keyboard', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} disableInjectCSS>
      <Tabs defaultValue="a" onValueChange={change}>
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Tab value="b" aria-disabled>
            B
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>
  )
  const tab = page.getByRole('tab', { name: 'B' })
  fireEvent.focus(tab)
  fireEvent.keyDown(tab, { key: 'Enter' })
  expect(change).not.toHaveBeenCalled()
  expect(tab.tabIndex).toBe(-1)
})
