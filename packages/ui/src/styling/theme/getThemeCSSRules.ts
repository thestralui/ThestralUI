import { simpleHash } from '@thestralui/core/style/hash'
import { getSetting } from '../config'
import { variableToString } from '../createVariable'
import type { CreateThestralUIProps, ThemeParsed, Variable } from '../types/types'
import { getOrCreateVariable } from '../../runtime/ports/cssVariables'
import { getAuthoredThemeScheme, themeSchemeSelectorPrefix } from './themes'
import { shouldBuildThemeCSS, themeRules } from '../../runtime/ports/themeRules'

const isProd = process.env.NODE_ENV === 'production'

const themeVarName = (themeKey: string) =>
  `--${process.env.THESTRALUI_CSS_VARIABLE_PREFIX || ''}${simpleHash(themeKey, 40)}`

// color token aliases that every theme leaves at the token's own value are
// declared once on the root instead of in every theme rule. the selector keeps
// the .tm_xxt marker so a client rebuilding themes from css recognizes the rule.
export function getSharedThemeCSSRule(
  colorTokens: Record<string, Variable>,
  keys: Iterable<string>
): string | undefined {
  if (!shouldBuildThemeCSS()) return
  let vars = ''
  for (const key of keys) {
    const token = colorTokens[key]
    vars += `${themeVarName(key)}:${getOrCreateVariable(token.val).variable};`
  }
  if (!vars) return
  const whitespace = !isProd && process.env.NODE_ENV === 'development' ? ' ' : ''
  return `:root, .tm_xxt${whitespace}{${vars}}`
}

type ThemeCSSProps = {
  config: CreateThestralUIProps
  themeName: string
  theme: ThemeParsed
  names: string[]
  hasDarkLight?: boolean
  // Use mutated variable prefix (mt) instead of regular (t) - for dynamic theme mutation
  useMutatedVariables?: boolean
  // theme keys declared by the shared root rule instead of this theme's rule
  sharedKeys?: Set<string>
  defaultName?: string
}

export function getThemeCSSRules(props: ThemeCSSProps): string[] {
  if (!shouldBuildThemeCSS()) return []
  return themeRules(
    props,
    simpleHash,
    getAuthoredThemeScheme,
    themeSchemeSelectorPrefix,
    variableToString,
    getSetting('shouldAddPrefersColorThemes'),
    getSetting('selectionStyles')
  )
}
