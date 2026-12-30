import type { FillInFont, GenericFont } from '@thestralui/core/style/config/schema'
import { createFont } from '@thestralui/core/typography/create-family'

import {
  webSystemFontSizes,
  nativeSystemFontSizes,
  systemLineHeight,
  v5LineHeight,
  systemFontMetrics,
  type SystemFontScale,
} from '@thestralui/core/typography/system'
export { webSystemFontSizes, nativeSystemFontSizes, type SystemFontScale }

type SystemFontSizes = Record<string | number, number>
type SystemFontKeys<Sizes extends SystemFontSizes> = keyof Sizes & (string | number)

type CreateSystemFontOptions<A extends GenericFont, Sizes extends SystemFontSizes> = {
  font?: Partial<A>
  sizes?: Sizes
  sizeLineHeight?: (fontSize: number) => number
  sizeSize?: (size: number) => number
  family?: string
  weight?: GenericFont['weight']
  letterSpacing?: GenericFont['letterSpacing']
}

const isWeb = process.env.THESTRALUI_TARGET === 'web'
const isNative = process.env.THESTRALUI_TARGET === 'native'

export const systemFontFamily = {
  web: '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  native: 'System',
} as const

export const defaultSystemFontSizes: SystemFontScale = isNative
  ? nativeSystemFontSizes
  : webSystemFontSizes

export const defaultSystemFontLineHeight = (size: number): number =>
  systemLineHeight(size, isNative)

// the v5 config pins these so upgrading the package does not resize a v5 app
export const v5WebSystemFontSizes = {
  1: 12,
  2: 13,
  3: 14,
  4: 15,
  5: 16,
  6: 18,
  7: 22,
  8: 26,
  9: 30,
  10: 40,
  11: 46,
  12: 52,
  13: 60,
  14: 70,
  15: 85,
  16: 100,
} as const

export const v5NativeSystemFontSizes = {
  1: 11,
  2: 12,
  3: 15,
  4: 17,
  5: 20,
  6: 22,
  7: 24,
  8: 28,
  9: 32,
  10: 40,
  11: 46,
  12: 52,
  13: 60,
  14: 70,
  15: 85,
  16: 100,
} as const

export const v5SystemFontSizes:
  | typeof v5NativeSystemFontSizes
  | typeof v5WebSystemFontSizes = isNative
  ? v5NativeSystemFontSizes
  : v5WebSystemFontSizes

export const v5SystemFontLineHeight = (size: number): number =>
  v5LineHeight(size, isNative)

export const createSystemFont = <
  A extends GenericFont,
  Sizes extends SystemFontSizes = typeof webSystemFontSizes,
>(
  options: CreateSystemFontOptions<A, Sizes> = {}
): FillInFont<A, SystemFontKeys<Sizes>> => {
  const {
    sizeLineHeight = defaultSystemFontLineHeight,
    sizeSize = (size) => Math.round(size),
    family = isWeb ? systemFontFamily.web : systemFontFamily.native,
    weight = {
      1: '400',
    },
    letterSpacing = {
      4: 0,
    },
  } = options
  const font = options.font
  const sizes = options.sizes ?? defaultSystemFontSizes
  const fontSizes = font?.size ?? {}

  const { size, lineHeight } = systemFontMetrics(
    sizes,
    fontSizes,
    sizeSize,
    sizeLineHeight
  )

  return createFont({
    family,
    lineHeight,
    weight,
    letterSpacing,
    ...(font as any),
    size,
  }) as FillInFont<A, SystemFontKeys<Sizes>>
}
