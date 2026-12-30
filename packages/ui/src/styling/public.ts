export { styled } from './styled'
export { simpleHash } from './helpers'
export { forceUpdateThemes } from './theme/themeRegistry'
export { getConfig, updateConfig } from './config'
export type {
  CreateThestralUIProps,
  FontSizeTokens,
  ThemeDefinition,
  ThemeName,
  ThemeParsed,
} from './types/types'

export let getMutatedAutoVariableCSS: () => string

export function bindStylingPublic(host: {
  getMutatedAutoVariableCSS: typeof getMutatedAutoVariableCSS
}) {
  ;({ getMutatedAutoVariableCSS } = host)
}
