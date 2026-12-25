import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { PopperArrow, PopperProviderFast } from '@thestralui/popper'
import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)

test.each([
  ['top', 'bottom'],
  ['bottom-start', 'top'],
  ['left', 'right'],
  ['right-end', 'left'],
] as const)('arrow offset moves outward from the %s content edge', (placement, edge) => {
  const arrow = (offset?: number) => (
    <ThestralUIProvider config={config}>
      <PopperProviderFast placement={placement} arrowStyle={{ centerOffset: 0 }}>
        <PopperArrow size={8} offset={offset} data-testid="arrow" />
      </PopperProviderFast>
    </ThestralUIProvider>
  )
  const view = render(arrow())
  const distance = () => getComputedStyle(view.getByTestId('arrow').parentElement!)[edge]
  expect(distance()).toBe('-8px')
  view.rerender(arrow(3))
  expect(distance()).toBe('-11px')
  view.rerender(arrow(-2))
  expect(distance()).toBe('-6px')
})
