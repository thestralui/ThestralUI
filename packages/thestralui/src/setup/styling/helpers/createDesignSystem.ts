import { isWeb } from '../../constants/index'
import type {
  CreateThestralUIProps,
  DedupedThemes,
  ThemeParsed,
  Variable,
} from '@thestralui/ui/styling/types/types'
import { registerCSSVariable, variableToCSS } from './registerCSSVariable'
import { getConfigMaybe } from '@thestralui/ui/styling/config'
import { getBaseCSS } from '../../dom/baseCSS'
import {
  getSharedThemeCSSRule,
  getThemeCSSRules,
} from '../../platform/ui/styling/theme/getThemeCSSRules'
import {
  buildCSSRuleSets as buildRules,
  getCSS as renderCSS,
  type GetCSSState,
  type ThemeConfig,
} from '@thestralui/web/styling/design-system'
export { createFontCSS, type GetCSSState } from '@thestralui/web/styling/design-system'

export function buildCSSRuleSets(
  declarations: string[],
  fonts: Parameters<typeof buildRules>[1],
  defaultFontToken = ''
) {
  return buildRules(declarations, fonts, defaultFontToken, isWeb)
}

export function getCSS(
  theme: ThemeConfig,
  opts: Parameters<typeof renderCSS>[1],
  state: GetCSSState
) {
  // The output adapter returns an empty string for prebuilt stylesheets.
  // Test here too, before passing the browser stylesheet factory by reference.
  if (process.env.THESTRALUI_DID_OUTPUT_CSS) return ''
  return renderCSS(theme, opts, state, getConfigMaybe, getBaseCSS)
}

/**
 * Generates CSS for tokens - registers CSS variables and builds declaration strings
 */
export function createTokenCSS(
  tokens: Record<string, Record<string, Variable>>,
  shouldTokenCategoryHaveUnits: (category: string) => boolean
): string[] {
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
    const declarations: string[] = []
    const sortedTokenKeys = Object.keys(tokens).sort()

    for (const key of sortedTokenKeys) {
      const sortedSubKeys = Object.keys(tokens[key]).sort()
      for (const skey of sortedSubKeys) {
        const variable = tokens[key][skey] as Variable

        if (isWeb) {
          registerCSSVariable(variable)
          const variableNeedsPx = variable.needsPx === true
          const categoryNeedsPx = shouldTokenCategoryHaveUnits(key)
          const shouldBeUnitless = !(variableNeedsPx || categoryNeedsPx)
          declarations.push(variableToCSS(variable, shouldBeUnitless))
        }
      }
    }

    return declarations
  }
  return []
}

// Relative classes share a host and have equal specificity. A child can be
// deduped into an earlier palette (e.g. light_white_Button into light_Button),
// so emit its ancestors first, keeping adjacent aliases in one rule. Visit
// names individually because two palettes can alias each other's children.
function orderThemeCSS(groups: DedupedThemes): DedupedThemes {
  const pending = new Map<string, ThemeParsed>()
  for (const { names, theme } of groups) {
    for (const name of names) pending.set(name, theme)
  }

  const ordered: DedupedThemes = []
  function emit(name: string) {
    const theme = pending.get(name)
    if (!theme) return
    pending.delete(name)
    const last = ordered[ordered.length - 1]
    if (last?.theme === theme) last.names.push(name)
    else ordered.push({ names: [name], theme })
  }

  for (const { names } of groups) {
    // The first name owns the scheme's body colors and root selectors.
    if (names[0] === 'light' || names[0] === 'dark') emit(names[0])
    for (const name of names) {
      for (let i = name.indexOf('_'); i !== -1; i = name.indexOf('_', i + 1)) {
        const parent = name.slice(0, i)
        // The implicit scheme lives on the document, never on the child.
        if (parent !== 'light' && parent !== 'dark') emit(parent)
      }
    }
    for (const name of names) emit(name)
  }
  return ordered
}

/**
 * Generates theme CSS rules
 */
export function createThemeCSS(
  dedupedThemes: Array<{ names: string[]; theme: any }>,
  configIn: CreateThestralUIProps,
  colorTokens: Record<string, Variable> = {}
): string[] {
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
    let themeRuleSets: string[] = []

    if (isWeb) {
      // a color token alias is shared only when no theme overrides it, so a
      // nested theme that re-declares the token default can never be shadowed
      // by a parent theme's override
      const sharedKeys = new Set(dedupedThemes.length ? Object.keys(colorTokens) : [])
      // An unaffected scope must restore its token when nested under a contrast override.
      for (const values of Object.values(configIn.highContrastThemes ?? {})) {
        for (const key of Object.keys(values)) sharedKeys.delete(key)
      }
      for (const { theme } of dedupedThemes) {
        for (const key of sharedKeys) {
          if (theme[key]?.val !== colorTokens[key].val) sharedKeys.delete(key)
        }
      }
      const sharedRule = getSharedThemeCSSRule(colorTokens, sharedKeys)
      if (sharedRule) themeRuleSets.push(sharedRule)

      if (process.env.THESTRALUI_TARGET !== 'native') {
        dedupedThemes = orderThemeCSS(dedupedThemes)
      }
      const first = Object.keys(configIn.themes ?? {})[0]
      for (const { names, theme } of dedupedThemes) {
        const nextRules = getThemeCSSRules({
          config: configIn,
          themeName: names[0],
          names,
          theme,
          sharedKeys,
          // Light is the implicit default of legacy two-scheme CSS. Only
          // other authored defaults need an explicit ordering marker.
          defaultName: first !== 'light' && names.includes(first) ? first : undefined,
        })
        themeRuleSets = [...themeRuleSets, ...nextRules]
      }
    }

    return themeRuleSets
  }
  return []
}
