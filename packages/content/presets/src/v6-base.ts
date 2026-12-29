import { settings as baseSettings } from './settings'

export { shorthands } from './shorthands/v6'
export { createSystemFont, fonts as systemFonts } from './fonts'
export { breakpoints, media, mediaQueryDefaultActive } from './media'
export {
  tailwindSource,
  tailwindFontSize,
  tailwindLineHeight,
} from './v6-tailwind-scales.generated'

import {
  tailwindRadius,
  tailwindSize,
  tailwindSpace,
} from './v6-tailwind-scales.generated'

// space and size deliberately remain separate configured domains even though their default
// values coincide. z-index is literal, so its identity scale is not configured as tokens.
/**
 * Tailwind's `--container-*` scale, which is width-only by design: `max-w-3xl` is a
 * utility and `h-3xl` is not. It is spread into the width/inline-size domains below
 * and deliberately NOT into any height or block-size domain, so `width="$3xl"` is 768
 * while `height="$3xl"` finds nothing on the shared `size` scale and stays unresolved.
 * Adding it to `height` would invent a ThestralUI-only spelling the class path still
 * rejects. Documented for users in `docs/reference/guides/tailwind-mode.md`.
 */
const tailwindContainerSize = {
  '3xs': 256,
  '2xs': 288,
  xs: 320,
  sm: 384,
  md: 448,
  lg: 512,
  xl: 576,
  '2xl': 672,
  '3xl': 768,
  '4xl': 896,
  '5xl': 1024,
  '6xl': 1152,
  '7xl': 1280,
} as const

// The standard control scales can be composed without loading width, border,
// shadow and perspective values into an otherwise compact island.
export const sizingTokens = {
  radius: {
    0: 0,
    1: 3,
    2: 5,
    3: 7,
    4: 9,
    5: 10,
    6: 16,
    7: 19,
    8: 22,
    9: 26,
    10: 34,
    11: 42,
    12: 50,
    ...tailwindRadius,
  },
  size: tailwindSize,
  space: tailwindSpace,
} as const

export const tokens = {
  space: tailwindSpace,
  size: tailwindSize,
  width: {
    ...tailwindSize,
    ...tailwindContainerSize,
  },
  minWidth: { ...tailwindSize, ...tailwindContainerSize },
  maxWidth: { ...tailwindSize, ...tailwindContainerSize },
  inlineSize: { ...tailwindSize, ...tailwindContainerSize },
  minInlineSize: { ...tailwindSize, ...tailwindContainerSize },
  maxInlineSize: { ...tailwindSize, ...tailwindContainerSize },
  flexBasis: { ...tailwindSize, ...tailwindContainerSize },
  borderWidth: {
    0: 0,
    1: 1,
    2: 2,
    4: 4,
    8: 8,
  },
  outlineWidth: {
    0: 0,
    1: 1,
    2: 2,
    4: 4,
    8: 8,
  },
  outlineOffset: {
    0: 0,
    1: 1,
    2: 2,
    4: 4,
    8: 8,
    '-1': -1,
    '-2': -2,
    '-4': -4,
    '-8': -8,
  },
  boxShadow: {
    '2xs': '0 1px rgb(0 0 0 / 0.05)',
    xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    sm: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
    '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
    inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
  },
  perspective: {
    dramatic: 100,
    near: 300,
    normal: 500,
    midrange: 800,
    distant: 1200,
  },
  radius: sizingTokens.radius,
} as const

/** v6 theme keys are hyphenated, so the v5 spelling in ./settings does not apply */
export const selectionStyles = (theme: Partial<Record<string, string>>) =>
  theme['color-5']
    ? {
        backgroundColor: theme['color-5'],
        color: theme['color-11'],
      }
    : null

export const settings = {
  ...baseSettings,
  selectionStyles,
}
