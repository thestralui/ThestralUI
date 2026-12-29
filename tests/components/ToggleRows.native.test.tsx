import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { ToggleGroup } from 'thestralui'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a horizontal ToggleGroup can wrap at its minimum button width', () => {
  const page = mount(
    <ToggleGroup type="single" testID="row" width={80}>
      <ToggleGroup.Item value="a" />
      <ToggleGroup.Item value="b" />
    </ToggleGroup>
  )
  const style = Object.assign({}, ...[page.getByTestId('row').props.style].flat(Infinity))
  expect(style.flexWrap).toBe('wrap')
})
