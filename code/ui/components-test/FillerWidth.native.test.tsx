import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { EnsureFlexed } from 'thestralui'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a zero-height flex helper uses available width and never forces a minimum', () => {
  const page = mount(<EnsureFlexed testID="fill" />)
  const style = page.getByTestId('fill', { includeHiddenElements: true }).props.style
  expect(style.width).toBe('100%')
  expect(style.minWidth ?? 0).toBe(0)
  expect(style.flexShrink).toBe(1)
  expect(style.height).toBe(0)
})
