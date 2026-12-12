// v6 defaults: aligned scales and the statically generated recipe-tree themes.
import {
  tailwindColors,
  themes,
  tokens as themeTokens,
  type Theme,
  type ThemeNames,
  type Themes,
} from '@thestralui/themes'
import type { CreateThestralUIProps } from '@thestralui/web'
import { animations } from './animations-css'
import { createV6Config, tokens as baseTokens } from './v6-base'
import type { V6Colors } from './v6-base'

export * from './v6-base'
export { tailwindColors, themes }
export type { Theme as V6Theme, ThemeNames as V6ThemeNames, Themes as V6Themes }

/** the Tailwind colors pack: color tokens + themes generated from the same palette */
export const colors = {
  themes,
  colorTokens: themeTokens.color,
} satisfies V6Colors

export const tokens = {
  ...baseTokens,
  color: themeTokens.color,
} as const

const contrastColors = {
  'border-color': 'color',
  'border-color-disabled': 'color',
  'outline-color': 'color',
  'placeholder-color': 'color',
}

export const defaultConfig = {
  highContrastThemes: { light: contrastColors, dark: contrastColors },
  ...createV6Config(colors),
  animations,
} satisfies CreateThestralUIProps
