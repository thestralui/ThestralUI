import { expect, test } from 'vitest'
import { createThestralUI } from 'thestralui/styling'
import {
  getInlineValuesFromProps,
  getMergedInlineTheme,
} from '@thestralui/ui/styling/theme/variables'
import { setAuthoredThemeScheme } from '@thestralui/ui/styling/theme/themes'
import { themeUpdateStateKey } from '@thestralui/ui/styling/theme/themeUpdateState'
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
  parent: Parameters<typeof getMergedInlineTheme>[0] = (
    config.themes as Record<string, typeof config.themes.light>
  )[name]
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
test('numeric payloads of conditional clauses remain native numbers', () => {
  expect(apply({ width: '4 light:8 dark:9' }).width.val).toBe(8)
  expect(apply({ width: '4 light:8 dark:9' }, 'dark').width.val).toBe(9)
})
test('an authored appearance wins over a conflicting name prefix', () => {
  expect(apply({ color: 'light:#123 dark:#456' }, 'light_night').color.val).toBe('#456')
})
test('an opposite-only override cannot reuse an outer dynamic pair', () => {
  const parent = apply({ color: 'light:#111 dark:#222' })
  const next = apply({ color: 'dark:source' }, 'light', parent)
  expect(next.color.val).toBe('#111')
  expect((next as any)[themeUpdateStateKey]?.pairs.color).toBeUndefined()
  const ref = apply({ color: 'light:#123 dark:source', source: 'dark:#abc' })
  expect((ref as any)[themeUpdateStateKey]?.pairs.color).toBeUndefined()
})
