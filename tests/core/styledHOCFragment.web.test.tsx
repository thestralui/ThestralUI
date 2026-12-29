process.env.THESTRALUI_TARGET = 'web'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ThestralUIProvider,
  View,
  createStyledHOC,
  createThestralUI,
} from '@thestralui/core'
import { render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
// the shape of SelectViewport on web: a styled HOC whose render returns a Fragment
const Pair = createStyledHOC(View, () => (
  <>
    <View testID="first" />
    <div data-testid="host" />
  </>
))

// React validates Fragment props only when it reconciles an update, so render twice
test('a styled HOC that renders a Fragment passes no props to the Fragment', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const tree = () => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Pair />
      </ThestralUIProvider>
    )
    const { getByTestId, rerender } = render(tree())
    rerender(tree())
    expect(getByTestId('first')).toBeTruthy()
    expect(getByTestId('host').hasAttribute('data-disable-theme')).toBe(false)
    expect(
      error.mock.calls.filter((call) => String(call[0]).includes('React.Fragment'))
    ).toEqual([])
  } finally {
    error.mockRestore()
  }
})
