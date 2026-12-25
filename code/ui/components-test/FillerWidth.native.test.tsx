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

test('a native width helper has no intrinsic text to widen a horizontal scroller', () => {
  const page = mount(<EnsureFlexed testID="fill" />)
  const filler = page.getByTestId('fill', { includeHiddenElements: true })
  expect(filler.children).toHaveLength(0)
  expect(filler.props.style.maxWidth).toBe('100%')
})

test('the sizing helper stays out of the flex gap sequence', () => {
  const page = mount(<EnsureFlexed testID="fill" />)
  const filler = page.getByTestId('fill', { includeHiddenElements: true })
  expect(filler.props.style.position).toBe('absolute')
})
