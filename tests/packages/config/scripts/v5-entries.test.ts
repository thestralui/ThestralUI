import { describe, expect, test } from 'bun:test'

import { createThestralUI } from 'thestralui'
import { defaultConfig, themes, tokens } from 'thestralui/presets/v5'
import {
  defaultConfig as subtleDefaultConfig,
  themes as subtleThemes,
} from 'thestralui/presets/v5-subtle'
import { defaultConfig as v6DefaultConfig } from 'thestralui/presets/v6'
import { toV6Themes } from '@thestralui/presets/v6-themes'

describe('v5 compatibility config', () => {
  test('preserves the v5 size and space scales beside the v6 default', () => {
    expect(tokens.size['4']).toBe(44)
    expect(tokens.space['4']).toBe(18)
    expect(tokens.size['0-5']).toBe(4)
    expect(tokens.space['0-5']).toBe(1)
    expect(v6DefaultConfig.tokens.size['4']).toBe(16)
    expect(v6DefaultConfig.tokens.space['4']).toBe(16)
  })

  test('preserves the generated 12-step themes and surface names', () => {
    expect(themes.light.color12).toBeTruthy()
    expect(themes.light_surface1).toBeTruthy()
    expect(themes.dark_blue_surface2).toBeTruthy()
    expect('light_Button' in themes && themes.light_Button).toBeTruthy()
    expect(subtleThemes.light_blue.color1).not.toBe(themes.light_blue.color1)
  })

  test('creates normal and subtle ThestralUI configs', () => {
    const normal = createThestralUI(defaultConfig)
    const subtle = createThestralUI({ ...subtleDefaultConfig, themes: subtleThemes })

    expect(normal.tokensParsed.size['4'].val).toBe(44)
    expect(normal.tokensParsed.space['4'].val).toBe(18)
    const bodySizes = normal.fontsParsed.body.size
    const headingLineHeight = normal.fontsParsed.heading.lineHeight?.['4']
    expect(bodySizes['1']).toMatchObject({ val: 12 })
    expect(bodySizes['4']).toMatchObject({ val: 15 })
    expect(bodySizes['4']).toMatchObject({ needsPx: true })
    expect(headingLineHeight).toMatchObject({ val: 22 })
    expect(subtle.themes.light_blue.color9.val).toBeTruthy()
    expect(subtle.themes.light_blue.color9.val).not.toBe(
      normal.themes.light_blue.color9.val
    )
    for (const config of [normal, subtle]) {
      for (const scheme of ['light', 'dark'] as const) {
        const stroke = config.themes[scheme]['border-color-disabled']?.val
        expect(stroke).toBeString()
        expect(config.themes[`${scheme}_white`]['border-color-disabled']?.val).toBe(
          stroke
        )
      }
    }
  })

  test('can adopt the v3 theme-key grammar without changing v5 values', () => {
    const converted = toV6Themes({ light: themes.light, light_alias: themes.light })

    expect(converted.light['background-hover']).toBe(themes.light.backgroundHover)
    expect(converted.light['border-color']).toBe(themes.light.borderColor)
    expect(converted.light['border-color-disabled']).toBe(
      themes.light.borderColorDisabled
    )
    expect(converted.light.borderColorDisabled).toBe(themes.light.borderColorDisabled)
    // the ramp keeps its v5 step numbers and values; only the spelling moves
    expect(converted.light['color-11']).toBe(themes.light.color11)
    expect(converted.light).not.toHaveProperty('backgroundHover')
    expect(converted.light).not.toHaveProperty('color11')
    expect(converted.light['color-12']).toBe(themes.light.color12)
    expect(converted.light_alias).toBe(converted.light)
  })
})
