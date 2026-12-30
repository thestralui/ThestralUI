import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  Configuration,
  createThestralUI,
  ThestralUIProvider,
  Theme,
  useConfiguration,
  useThemeName,
} from 'thestralui/styling'

test('explicit undefined in a nested configuration preserves the parent settings', () => {
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  function Current() {
    return <span>{String(useConfiguration().disableSSR)}</span>
  }
  const view = render(
    <ThestralUIProvider config={config}>
      <Configuration disableSSR>
        <Configuration disableSSR={undefined}>
          <Current />
        </Configuration>
      </Configuration>
    </ThestralUIProvider>
  )
  expect(view.container.textContent).toBe('true')
})

test('a name ending in true does not alias the forceClassName flag', () => {
  const defaults = getDefaultThestralUIConfig('web')
  const config = createThestralUI({
    ...defaults,
    themes: {
      ...defaults.themes,
      light_brand: defaults.themes.light,
      light_brandtrue: defaults.themes.dark,
    },
  })
  function Reader() {
    return <span>{useThemeName()}</span>
  }
  const scene = (first: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Theme name={first ? 'brandtrue' : 'brand'} forceClassName={!first}>
        <Reader />
      </Theme>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  expect(page.container.textContent).toBe('light_brandtrue')
  page.rerender(scene(false))
  expect(page.container.textContent).toBe('light_brand')
})
