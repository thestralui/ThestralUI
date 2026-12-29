process.env.THESTRALUI_TARGET = 'web'

import { describe, expect, test } from 'vitest'

import config from '@thestralui/test-config'
import {
  createThemes,
  type ThemeDefinitionContext,
} from '../../packages/core/src/theme/createThemes'
import { isVariable } from '@thestralui/ui/styling/createVariable'
import { createThestralUI } from 'thestralui/styling'

describe('createThestralUI', () => {
  test('ignores invalid authored scheme metadata without changing theme values', () => {
    const light = { background: '#fff' }
    const key = Symbol.for('thestralui.theme.scheme')
    Object.defineProperty(light, key, { value: 'invalid' })
    const parsed = createThestralUI({
      ...config.getDefaultThestralUIConfig(),
      themes: { light },
    })
    expect(Reflect.get(parsed.themes.light, key)).toBeUndefined()
    expect(parsed.themes.light.background.val).toBe('#fff')
  })

  test('keeps authored theme scheme through config parsing without CSS tokens', () => {
    const tree = {
      light: { scheme: 'light', values: { background: 'gray' } },
      dark: { scheme: 'dark', values: { background: 'gray' } },
      children: {
        inverse: ({ parent }: ThemeDefinitionContext) =>
          ({
            scheme: parent.scheme === 'light' ? 'dark' : 'light',
            values: { background: 'gray' },
          }) as const,
      },
    } as const
    const themes = createThemes({ color: { gray: '#888' } }, tree)
    const parsed = createThestralUI({ ...config.getDefaultThestralUIConfig(), themes })
    const key = Symbol.for('thestralui.theme.scheme')
    expect(Reflect.get(parsed.themes.light_inverse, key)).toBe('dark')
    expect(Reflect.get(parsed.themes.dark_inverse, key)).toBe('light')
    expect(Reflect.get(parsed.themes.light, key)).toBe('light')
    expect(Reflect.get(parsed.themes.dark, key)).toBe('dark')
    expect(Object.keys(parsed.themes.light_inverse)).not.toContain(key)
    expect(parsed.getCSS()).not.toContain('thestralui.theme.scheme')
  })

  test(`z-index resolves to correct unitless values`, () => {
    const theme = createThestralUI(config.getDefaultThestralUIConfig())
    expect(theme.themeConfig.cssRuleSets[0].includes('--t-zIndex-1:100;')).toBeTruthy()
    expect(theme.tokensParsed.zIndex['1'].name).toEqual('t-zIndex-1')
    expect(theme.tokensParsed.zIndex['1'].variable).toEqual('var(--t-zIndex-1)')
    expect(theme.tokensParsed.zIndex['1'].val).toEqual(100)
  })

  test(`font reset uses the configured default family when another font sorts first`, () => {
    const baseConfig = config.getDefaultThestralUIConfig()
    const alternate = {
      ...baseConfig.fonts.body,
      family: 'AlphabeticallyFirst',
      lineHeight: {
        3: 111,
      },
    }
    const theme = createThestralUI({
      ...baseConfig,
      fonts: {
        aaa: alternate,
        ...baseConfig.fonts,
      },
      settings: {
        ...baseConfig.settings,
        defaultFont: 'body',
      },
    })

    const rootFontRule = theme.themeConfig.cssRuleSets.find((rule: string) =>
      rule.includes('.is_View')
    )
    const body = theme.fontsParsed.body.family
    const alternateHeight = theme.fontsParsed.aaa.lineHeight?.['3']
    if (!isVariable(body) || !isVariable(alternateHeight)) {
      throw new Error('Expected parsed font variables')
    }
    expect(rootFontRule).toContain(body.variable)
    expect(rootFontRule).not.toContain(alternateHeight.variable)
    expect(rootFontRule).not.toContain('line-height')
    expect(rootFontRule).toContain(':where(')
  })

  test(`design-system defaults do not outrank direct atomic styles`, () => {
    const theme = createThestralUI(config.getDefaultThestralUIConfig())
    const css = theme.getCSS()

    expect(css).toContain(':where(.is_View) { display: flex;')
    expect(css).toContain(':where(.is_Text) { display: inline;')
    expect(css).not.toContain('\n.is_View { display: flex;')
    expect(css).not.toContain('\n.is_Text { display: inline;')
    // the html.* host reset: zero specificity, generated from the tag display
    // table, and never setting display so the browser stylesheet decides
    expect(css).toContain(':where(.is_DOM) { margin: 0; padding: 0; }')
    expect(css).toContain('a.is_DOM')
    expect(css).toContain('button.is_DOM')
    expect(css).not.toContain(':where(.is_DOM) { display:')
  })

  test(`font reset uses body without depending on sort order when defaultFont is omitted`, () => {
    const baseConfig = config.getDefaultThestralUIConfig()
    const fonts = {
      ...baseConfig.fonts,
      aaa: {
        ...baseConfig.fonts.body,
        family: 'AlphabeticallyFirst',
        lineHeight: {
          3: 111,
        },
      },
    }
    const settingsWithoutDefaultFont = { ...baseConfig.settings }
    Reflect.deleteProperty(settingsWithoutDefaultFont, 'defaultFont')
    const withoutDefaultFont = createThestralUI({
      ...baseConfig,
      fonts,
      settings: settingsWithoutDefaultFont,
    })
    const withExplicitDefault = createThestralUI({
      ...baseConfig,
      fonts,
      settings: {
        ...settingsWithoutDefaultFont,
        defaultFont: 'body',
      },
    })

    expect(withoutDefaultFont.defaultFontToken).toBe('body')
    expect(withoutDefaultFont.themeConfig.cssRuleSets).toEqual(
      withExplicitDefault.themeConfig.cssRuleSets
    )
  })

  test(`settings.defaultFont must name a configured font`, () => {
    const baseConfig = config.getDefaultThestralUIConfig()

    expect(() =>
      createThestralUI({
        ...baseConfig,
        settings: {
          ...baseConfig.settings,
          defaultFont: 'missing',
        },
      })
    ).toThrow(
      'settings.defaultFont points to missing font "missing". Configure fonts.missing or choose an existing default.'
    )
  })
})
