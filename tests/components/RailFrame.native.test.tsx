import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/index'

import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a system slider receives authored frame constraints along with the layout callback', () => {
  const layout = vi.fn()
  const page = mount(
    <Slider
      native
      width={120}
      flex={2}
      marginLeft={8}
      style={{ marginRight: 5 }}
      onLayout={layout}
    />
  )
  const host = page.UNSAFE_root.findByType('SystemInputView' as never)
  const style = Object.assign({}, ...[host.props.style].flat(Infinity))
  expect(style).toMatchObject({ width: 120, marginLeft: 8, marginRight: 5 })
  expect(style.flexGrow ?? style.flex).toBe(2)
  expect(host.props.onLayout).toBe(layout)
})
