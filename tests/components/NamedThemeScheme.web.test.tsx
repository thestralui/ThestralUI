import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { render } from '@testing-library/react'
import { createThestralUI, ThestralUIProvider, withThemeScheme } from 'thestralui'
import { themes, toV6Themes } from 'thestralui/presets/v6'
import { useThemeScheme } from 'thestralui/styling'
import { expect, test } from 'vitest'

function Scheme() {
  const scheme = useThemeScheme()
  return <output>{scheme}</output>
}

function checkPalette(palette: Record<string, string>, scheme: 'light' | 'dark') {
  const config = createThestralUI({
    ...getDefaultThestralUIConfig('web'),
    themes: { harbor: palette },
    variables: { ink: { light: '#213', dark: '#fef' } },
  })
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="harbor" disableInjectCSS>
      <Scheme />
    </ThestralUIProvider>
  )
  expect(view.container.querySelector('output')?.textContent).toBe(scheme)
  expect(config.themes.harbor.ink.val).toBe(scheme === 'light' ? '#213' : '#fef')
  expect(config.getCSS()).not.toContain('--scheme:')
  expect(
    Object.getOwnPropertySymbols(config.themes.harbor).every(
      (key) => !Object.prototype.propertyIsEnumerable.call(config.themes.harbor, key)
    )
  ).toBe(true)
  view.unmount()
}

test('a renamed copy of a preset retains its original scheme', () => {
  checkPalette({ ...themes.dark, background: '#010203' }, 'dark')
  checkPalette({ ...themes.light }, 'light')
})

test('a custom palette can declare its scheme and keep it through copies', () => {
  const source = Object.freeze({ background: '#010203', color: '#fef' })
  const dark = withThemeScheme(source, 'dark')
  const light = withThemeScheme(dark, 'light')
  expect(dark).not.toBe(source)
  expect(Object.keys(dark)).toEqual(['background', 'color'])
  checkPalette({ ...dark }, 'dark')
  checkPalette({ ...light }, 'light')
  checkPalette({ ...toV6Themes({ dark }).dark }, 'dark')
})
