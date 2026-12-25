import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { Spacer } from '@thestralui/spacer'
import { getTokens, getVariableValue } from '@thestralui/core'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a parsed space variable remains a length rather than a stringified token key', () => {
  const variable = getTokens().space['4']
  const page = mount(<Spacer testID="empty" {...{ size: variable }} />)
  expect(page.getByTestId('empty').props.style.width).toBe(getVariableValue(variable))
})
test.each([
  ['30%', '30%'],
  ['21px', 21],
  ['2rem', 32],
] as const)('raw gap size %s retains its dimension', (size, expected) => {
  const props: Record<string, unknown> = { size }
  const page = mount(<Spacer testID="empty" {...props} />)
  expect(page.getByTestId('empty').props.style.width).toBe(expected)
})
