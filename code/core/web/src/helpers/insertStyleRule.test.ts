import { afterEach, expect, test, vi } from 'vitest'
import { getThemeNameFromSelector, wrapStyleRules } from './insertStyleRule'

test('reads theme class names without specificity qualifiers', () => {
  expect(getThemeNameFromSelector(':root.t_light_blue:not(#t_theme_full_name)')).toBe(
    'light_blue'
  )
  expect(getThemeNameFromSelector(':root.t_dark .t_blue')).toBe('dark_blue')
  expect(getThemeNameFromSelector(':root.t_light .t_dark')).toBeUndefined()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

test('server CSS stays unlayered unless the host opts into a layer', () => {
  vi.stubEnv('THESTRALUI_CSS_LAYER', undefined)
  expect(wrapStyleRules('.a{}')).toBe('.a{}')
  expect(wrapStyleRules('')).toBe('')
  vi.stubEnv('THESTRALUI_CSS_LAYER', 'components')
  expect(wrapStyleRules('.a{}')).toBe('@layer components {\n.a{}\n}')
})

test('a CSSOM without layer support keeps the rules it can parse', () => {
  vi.stubEnv('THESTRALUI_CSS_LAYER', 'components')
  vi.stubGlobal('document', {})
  vi.stubGlobal('CSSLayerBlockRule', undefined)
  expect(wrapStyleRules('.a{}')).toBe('.a{}')
  vi.stubGlobal('CSSLayerBlockRule', class {})
  vi.stubGlobal('CSS', { supports: () => false })
  expect(wrapStyleRules('.a{}')).toBe('.a{}')
})
