import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { LinearGradient } from '@thestralui/linear-gradient'
import { render, cleanup } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)

test('omitting colors draws the documented black to white gradient', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <LinearGradient data-testid="default" />
      <LinearGradient data-testid="explicit" colors={['#000', '#fff']} />
    </ThestralUIProvider>
  )
  const background = (id: string) =>
    getComputedStyle(view.getByTestId(id).firstElementChild!).backgroundImage
  expect(background('explicit')).toContain('linear-gradient(')
  expect(background('default')).toBe(background('explicit'))
})
