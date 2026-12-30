process.env.THESTRALUI_TARGET = 'web'

import { isVariable } from '@thestralui/ui/styling/createVariable'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { simpleHash } from 'thestralui/styling'
import { expect, test } from 'vitest'

import { createThestralUI } from 'thestralui/styling'
import { updateTheme } from '@thestralui/ui/styling/theme/index'

const alias = (key: string) => `--${simpleHash(key, 40)}:`

test('color token aliases no theme overrides are declared once on the root', () => {
  const base = getDefaultThestralUIConfig()
  const conf = createThestralUI({
    ...base,
    tokens: {
      ...base.tokens,
      color: { shared: '#111111', overridden: '#222222' },
    },
    themes: {
      light: { background: '#ffffff', color: '#000000', overridden: '#aaaaaa' },
      dark: { background: '#000000', color: '#ffffff', overridden: '#bbbbbb' },
      dark_sub: { background: '#101010', color: '#eeeeee', overridden: '#cccccc' },
    },
  })

  const rules = conf.getCSS().split('\n')
  const sharedRules = rules.filter((rule) => rule.includes(alias('shared')))
  expect(sharedRules).toHaveLength(1)
  expect(sharedRules[0]).toMatch(/^:root, \.tm_xxt/)

  // an overridden token keeps its own value in every theme rule
  const overriddenRules = rules.filter((rule) => rule.includes(alias('overridden')))
  expect(overriddenRules.length).toBeGreaterThanOrEqual(3)
  expect(sharedRules[0]).not.toContain(alias('overridden'))

  // the JS themes still carry every token
  const nested = conf.themes.dark_sub
  if (!('shared' in nested) || !isVariable(nested.shared)) {
    throw new Error('Expected an inherited color variable')
  }
  expect(nested.shared.val).toBe('#111111')
})

test('higher contrast uses the current palette, including nested and deduplicated themes', () => {
  const base = getDefaultThestralUIConfig()
  const conf = createThestralUI({
    ...base,
    settings: { shouldAddPrefersColorThemes: true },
    tokens: { ...base.tokens, color: { rule: '#888' } },
    themes: {
      light: { color: '#111' },
      light_panel: { color: '#444' },
      dark: { color: '#eee' },
      brand: { color: '#444' },
    },
    highContrastThemes: {
      light: { rule: 'color', label: 'rule' },
      light_panel: { label: '#747474' },
    },
  })
  const lines = conf.getCSS().split('\n')
  const media = lines.filter((line) => line.includes('prefers-contrast:more'))
  const ruleFor = (name: string) =>
    media.find((line) => line.includes('.t_' + name + ':not(#t_theme_full_name)'))
  expect(ruleFor('light')).toContain('--rule:var(--color)')
  expect(ruleFor('light')).toContain('--label:var(--color)')
  expect(ruleFor('light_panel')).toContain('--rule:var(--color)')
  expect(ruleFor('light_panel')).toContain('--label:#747474')
  expect(ruleFor('brand')).toBeUndefined()
  expect(media.some((line) => line.includes('prefers-color-scheme:light'))).toBe(true)
  // A standalone scope without overrides must restore the regular token under a parent override.
  expect(
    lines.find((line) => line.includes('.t_brand:') && !media.includes(line))
  ).toContain('--rule:')

  updateTheme({ name: 'light_panel', theme: { color: '#123456' } })
  const injected = document.getElementById('t_theme_style_light_panel')?.textContent
  expect(injected).toContain(ruleFor('light_panel'))
})
