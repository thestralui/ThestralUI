import {
  tailwindColors,
  themes,
  tokens as themeTokens,
  type Theme,
  type ThemeNames,
  type Themes,
} from '@thestralui/themes'
import { tokens as baseTokens } from './create-v6'

export * from './create-v6'
export { tailwindColors, themes }
export type { Theme as V6Theme, ThemeNames as V6ThemeNames, Themes as V6Themes }

/** the Tailwind colors pack: color tokens + themes generated from the same palette */
export const colors = {
  themes,
  colorTokens: themeTokens.color,
}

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

export const highContrastThemes = { light: contrastColors, dark: contrastColors }
