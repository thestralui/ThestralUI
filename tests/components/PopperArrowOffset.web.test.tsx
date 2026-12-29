import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { PopperArrow, PopperProviderFast } from 'thestralui/unstyled'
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

test('token border widths extend the arrow clip by the same amount as numeric widths', async () => {
  const { getTokenValue } = await import('thestralui/styling')
  const stroke = Number(getTokenValue('1' as never, 'space'))
  expect(stroke).toBeGreaterThan(0)
  const view = render(
    <ThestralUIProvider config={config}>
      <PopperProviderFast placement="bottom" arrowStyle={{ centerOffset: 0 }}>
        <PopperArrow size={8} borderWidth="1" data-testid="token" />
        <PopperArrow size={8} borderWidth={stroke} data-testid="numeric" />
      </PopperProviderFast>
    </ThestralUIProvider>
  )
  const clipHeight = (id: string) =>
    getComputedStyle(view.getByTestId(id).parentElement!).height
  expect(clipHeight('numeric')).toBe(`${8 + stroke}px`)
  expect(clipHeight('token')).toBe(clipHeight('numeric'))
})
