// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vitest'
import { createThestralUI } from '../createThestralUI'
import { scanAllSheets } from './insertStyleRule'
import { getAuthoredThemeScheme } from './themes'

const schemeKey = Symbol.for('thestralui.theme.scheme')

function authored<T extends object>(values: T, scheme: 'light' | 'dark'): T {
  return Object.defineProperty({ ...values }, schemeKey, { value: scheme })
}

const originalEnv = process.env.NODE_ENV
const originalTarget = process.env.THESTRALUI_TARGET

afterEach(() => {
  process.env.NODE_ENV = originalEnv
  process.env.THESTRALUI_TARGET = originalTarget
  document.head.innerHTML = ''
})

test('split palette overrides keep authored names and numeric types across stylesheets', () => {
  process.env.THESTRALUI_TARGET = 'web'
  const key = 'theme key with spaces and a very long name that must be hashed'
  const server = createThestralUI({
    tokens: { color: {} },
    themes: { light: { [key]: 7 }, dark: { [key]: 9 } },
  })
  const cssName = server.themes.light[key].name
  const original = document.createElement('style')
  original.textContent = server.getCSS()
  const override = document.createElement('style')
  override.textContent = `.tm_xxt, :root .t_light { --${cssName}: 12 }`
  document.head.append(original, override)

  const palettes = scanAllSheets(true)!
  const light = palettes.find(({ names }) => names.includes('light'))!.theme
  const dark = palettes.find(({ names }) => names.includes('dark'))!.theme
  expect(light[key].val).toBe(12)
  expect(light[key].name).toBe(cssName)
  expect(light[cssName]).toBeUndefined()
  expect(dark[key].val).toBe(9)

  // An optimizer can also put the declaration in a block before its metadata.
  original.textContent = `.tm_xxt, :root .t_light { --${cssName}: 7 }`
  const metadata = encodeURIComponent(
    JSON.stringify({ keys: { [cssName]: key }, numbers: { [cssName]: 7 } })
  )
  override.textContent = `.tm_xxt, :root .t_light { --_tm_meta: "${metadata}" }`
  expect(scanAllSheets(true)?.[0].theme[key].val).toBe(7)
})

test('themes rebuilt from the generated css keep the scheme each theme was authored with', () => {
  process.env.THESTRALUI_TARGET = 'web'
  const lightValues = { background: '#ffffff', color: '#000000' }
  const darkValues = { background: '#000000', color: '#ffffff' }
  const themes = {
    light: authored(lightValues, 'light'),
    dark: authored(darkValues, 'dark'),
    // inverse is authored as the opposite scheme and dedupes into that base
    light_inverse: authored(darkValues, 'dark'),
    dark_inverse: authored(lightValues, 'light'),
    // an unauthored theme keeps the scheme its name implies, even when its
    // values match a base of the other scheme
    light_shade: { ...darkValues },
  }
  const config = { tokens: { color: {} }, themes }

  const server = createThestralUI(config)
  const style = document.createElement('style')
  style.textContent = server.getCSS()
  document.head.append(style)

  // a production client ships no theme values and rebuilds them from the css
  process.env.NODE_ENV = 'production'
  const client = createThestralUI({ ...config, themes: {} })

  const schemes = (parsed: { themes: Record<string, object> }) =>
    Object.fromEntries(
      Object.keys(themes).map((name) => [
        name,
        parsed.themes[name]
          ? (getAuthoredThemeScheme(parsed.themes[name]) ?? null)
          : 'missing',
      ])
    )
  expect(schemes(server)).toEqual({
    light: 'light',
    dark: 'dark',
    light_inverse: 'dark',
    dark_inverse: 'light',
    light_shade: null,
  })
  expect(schemes(client)).toEqual(schemes(server))
})
