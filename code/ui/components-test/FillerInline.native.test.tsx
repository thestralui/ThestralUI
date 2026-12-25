import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { EnsureFlexed, Text } from 'thestralui'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a hidden flex helper consumes no text inside an enclosing paragraph', () => {
  const page = mount(
    <Text numberOfLines={1}>
      Before
      <EnsureFlexed />
      After
    </Text>
  )
  expect(page.queryByText(/www/, { includeHiddenElements: true })).toBeNull()
})
