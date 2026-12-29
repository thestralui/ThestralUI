import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a native ToggleGroup applies the direction used by roving focus', () => {
  const page = mount(<ToggleGroup type="single" testID="row" dir="rtl" />)
  const style = Object.assign({}, ...[page.getByTestId('row').props.style].flat(Infinity))
  expect(style.direction).toBe('rtl')
})
