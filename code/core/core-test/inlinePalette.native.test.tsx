import { expect, test } from 'vitest'
import { createThestralUI } from '../web/src'
import {
  getInlineValuesFromProps,
  getMergedInlineTheme,
} from '../web/src/helpers/variables'
import { setAuthoredThemeScheme } from '../web/src/helpers/themes'
const colors = { color: '#111', source: '#abb', width: 4 }
const config = createThestralUI({
  tokens: { size: { '8': 80 } },
  themes: {
    light: colors,
    dark: colors,
    light_blue: colors,
    light_night: setAuthoredThemeScheme({ ...colors }, 'dark'),
  },
  highContrastThemes: { light: { color: 'source' } },
})
function apply(
  props: Record<string, unknown>,
  name = 'light',
  parent = config.themes[name]
) {
  return getMergedInlineTheme(
    parent,
    getInlineValuesFromProps(props, config)!,
    name,
    config
  )
}
test('native high contrast is transparent to ordinary theme clauses', () => {
  expect(apply({ color: 'blue:#fea' }, 'light_highContrast_blue').color.val).toBe('#fea')
})
test('raw platform colors keep their identity and distinct cache keys', () => {
  for (const color of [
    { semantic: ['labelColor'] },
    { resource_paths: ['?attr/textColorPrimary'] },
    { dynamic: { light: '#123', dark: '#456' } },
  ]) {
    expect(apply({ color }).color.val).toBe(color)
  }
})
test('a dropped key cannot shadow a configured token or create a cycle', () => {
  expect(apply({ width: '8', '8': 999 }).width.val).toBe(80)
  expect(apply({ color: 'unknown', unknown: 'color' }).color.val).toBe('unknown')
})
