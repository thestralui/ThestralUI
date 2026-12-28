import type { Theme as GeneratedTheme, ThemeNames } from './generated'
import type { AuthoredTheme } from './themeTypes'

export { themes } from './generated'
export type {
  Theme as GeneratedTheme,
  Themes as GeneratedThemes,
  ThemeNames,
} from './generated'
export type Theme = AuthoredTheme<GeneratedTheme>
export type Themes = Record<ThemeNames, Theme>
export { colorTokens, tailwindColors, tokens, type ColorTokenName } from './tokens'
