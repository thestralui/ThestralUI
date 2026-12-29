import { describe, expectTypeOf, test } from 'vitest'

import { themes as authoredThemes, type PaletteTheme } from '@thestralui/themes/builder'
import { themes, type ThemeNames } from '@thestralui/themes/generated'
import { themes as generatorInput } from '@thestralui/themes/themes.generate'
import type { Theme } from '@thestralui/themes'
import type { V5Theme } from '@thestralui/themes/v5'
import type { V5SubtleTheme } from '@thestralui/themes/v5-subtle'
import { tokens as v5Tokens } from '@thestralui/themes/v5-tokens'

describe('v6 theme types', () => {
  test('accepts earlier authored themes and types generated strokes as strings', () => {
    type Earlier<T> = Omit<T, 'border-color-disabled' | 'borderColorDisabled'>
    expectTypeOf<Earlier<Theme>>().toMatchTypeOf<Theme>()
    expectTypeOf<Earlier<PaletteTheme>>().toMatchTypeOf<PaletteTheme>()
    expectTypeOf<Earlier<V5Theme>>().toMatchTypeOf<V5Theme>()
    expectTypeOf<Earlier<V5SubtleTheme>>().toMatchTypeOf<V5SubtleTheme>()
    expectTypeOf(themes.light['border-color-disabled']).toEqualTypeOf<string>()
    expectTypeOf(authoredThemes.dark['border-color-disabled']).toEqualTypeOf<string>()
  })
  test('keeps generated names and keys finite', () => {
    expectTypeOf<keyof typeof generatorInput>().toEqualTypeOf<ThemeNames>()
    expectTypeOf<'light_brand_level2_level2'>().toMatchTypeOf<ThemeNames>()
    expectTypeOf(themes.light_red_level2.background).toEqualTypeOf<string>()
    expectTypeOf(authoredThemes.dark_inverse_level2['color-11']).toEqualTypeOf<string>()

    expectTypeOf(themes).not.toHaveProperty('light_blue')
    expectTypeOf(themes.light).not.toHaveProperty('color-12')
    expectTypeOf(themes).not.toHaveProperty('light_Button')
  })
})

describe('v5 token types', () => {
  test('keeps the generated positive and negative space keys', () => {
    expectTypeOf(v5Tokens.space[4]).toEqualTypeOf<number>()
    expectTypeOf(v5Tokens.space[-4]).toEqualTypeOf<number>()
  })
})
