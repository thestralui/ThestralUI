import type {
  CreateThemeOptions,
  CreateThemePalette,
  GenericTheme,
  ThemeMask,
} from './createThemeTypes'

export type ThemeInfo = {
  palette: CreateThemePalette
  definition: ThemeMask
  options?: CreateThemeOptions
  cache: Map<any, any>
}

// A mask must use the palette that made this theme, even after another
// builder produces the same public values under the same name.
const infoKey = Symbol('palette')

export function getThemeInfo(theme: GenericTheme | ThemeMask): ThemeInfo | undefined {
  return (theme as { [infoKey]?: ThemeInfo })[infoKey]
}

export function setThemeInfo(
  theme: GenericTheme | ThemeMask,
  info: Omit<ThemeInfo, 'cache'>
) {
  Object.defineProperty(theme, infoKey, { value: { ...info, cache: new Map() } })
}
