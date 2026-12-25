import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect, vi } from 'vitest'
import { Tabs } from 'thestralui'
import { render, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('minimum frames and padding yield to a strip narrower than one touch target', () => {
  const layout = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <Tabs defaultValue="a">
        <Tabs.List testID="list" onLayout={layout}>
          <Tabs.Tab value="a" testID="choice">
            A
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </ThestralUIProvider>
  )
  const size = () =>
    Object.assign({}, ...[page.getByTestId('choice').props.style].flat(Infinity))
  const resize = (width: number) =>
    act(() =>
      page
        .getByTestId('list')
        .props.onLayout({ nativeEvent: { layout: { width, height: 48, x: 0, y: 0 } } })
    )
  const original = size()
  resize(32)
  expect(size().minWidth).toBeLessThanOrEqual(32)
  expect(size().paddingStart + size().paddingEnd).toBeLessThan(32)
  resize(160)
  expect(size()).toMatchObject({
    minWidth: original.minWidth,
    paddingStart: original.paddingStart,
    paddingEnd: original.paddingEnd,
  })
  expect(layout).toHaveBeenCalledTimes(2)
})
