import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { cleanup, render } from '@testing-library/react'
import { Card } from 'thestralui'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

test('Card renders drawn variants and consumes platform props on web', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <Card testID="filled" variant="filled" />
      <Card testID="outlined" native variant="outlined" />
      <Card testID="elevated" variant="elevated" />
    </ThestralUIProvider>
  )
  const filled = view.getByTestId('filled')
  const outlined = view.getByTestId('outlined')
  const elevated = view.getByTestId('elevated')
  expect(outlined.hasAttribute('native')).toBe(false)
  expect(outlined.hasAttribute('variant')).toBe(false)
  expect(getComputedStyle(outlined).borderLeftWidth).toBe('1px')
  expect(getComputedStyle(filled).borderLeftWidth).not.toBe('1px')
  expect(getComputedStyle(elevated).boxShadow).toContain('6px')
})

test('decorative card backgrounds exclude even interactive descendants from keyboard and speech', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Card>
        <Card.Background testID="art">
          <button type="button">Decoration</button>
        </Card.Background>
      </Card>
    </ThestralUIProvider>
  )
  const art = page.getByTestId('art')
  expect(art.getAttribute('aria-hidden')).toBe('true')
  expect(art.hasAttribute('inert')).toBe(true)
})
