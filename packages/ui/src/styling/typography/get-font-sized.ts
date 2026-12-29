import { fontStyleForSize } from '../../../../core/src/typography/fontStyle'
import type { FontSizeTokens } from '../public'
import { styled } from '../public'

/**
 * `size` is the font scale only: a font.size key, a raw px number, or `true`
 * for the default. `true` reads the type-scale key when the active font
 * carries it, else the numeric default, so every shipped config keeps its
 * current default (`sm` on v6, `4` on v5 and the default config).
 */
export type GetFontSizedInput = FontSizeTokens | number | true

export const getFontSized: ReturnType<typeof styled.dynamic<GetFontSizedInput>> =
  styled.dynamic<GetFontSizedInput>((sizeTokenIn = true, env) => {
    const { font, fontFamily } = env
    return fontStyleForSize(sizeTokenIn, font, fontFamily)
  })
