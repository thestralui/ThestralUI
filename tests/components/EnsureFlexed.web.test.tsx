import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { isInaccessible, render } from '@testing-library/react'
import { EnsureFlexed, ThestralUIProvider, createThestralUI } from 'thestralui'
import { expect, test } from 'vitest'

test('the sizing text in EnsureFlexed is hidden from assistive technology', () => {
  const config = createThestralUI(getDefaultThestralUIConfig())
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <EnsureFlexed />
    </ThestralUIProvider>
  )
  expect(isInaccessible(view.getByText(/^w+$/))).toBe(true)
})
