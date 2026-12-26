import { simpleHash } from '@thestralui/helpers'
import { getSetting } from '../config'
import { THEME_CLASSNAME_PREFIX } from '../constants/constants'
import { variableToString } from '../createVariable'
import type { CreateThestralUIProps, ThemeParsed, Variable } from '../types'
import { getOrCreateVariable, getOrCreateMutatedVariable } from './registerCSSVariable'
import { isUnitlessVariableKey } from './variableValue'
import { sortString } from './sortString'
import {
  getAuthoredThemeScheme,
  getHighContrastValues,
  themeSchemeSelectorPrefix,
} from './themes'

const isProd = process.env.NODE_ENV === 'production'

const schemes = ['light', 'dark'] as const
const schemeRoot = /^\.t_(dark|light)(?: |$)/

// empty when CSS was already extracted at build time, and on native
const shouldBuildThemeCSS = () =>
  !process.env.THESTRALUI_DID_OUTPUT_CSS &&
  process.env.THESTRALUI_TARGET !== 'native' &&
  (!process.env.THESTRALUI_DOES_SSR_CSS ||
    process.env.THESTRALUI_DOES_SSR_CSS === 'mutates-themes' ||
    process.env.THESTRALUI_DOES_SSR_CSS === 'false')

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
  const { config, theme } = props
  let vars = ''

  const variableCreator = props.useMutatedVariables
    ? getOrCreateMutatedVariable
    : getOrCreateVariable

  const keys: Record<string, string> = Object.create(null)
  const numbers: Record<string, number> = Object.create(null)
  for (const themeKey in theme) {
    if (props.sharedKeys?.has(themeKey)) continue
    const variable = theme[themeKey] as Variable
    // needsPx values (px() config variables, "Npx" theme strings) must keep
    // their unit in CSS while staying numeric for native
    // Looking up a unitless scale by numeric value can alias a length token
    // with the same number (for example a 2px spacing token).
    const value =
      typeof variable.val === 'number' &&
      !variable.needsPx &&
      isUnitlessVariableKey(themeKey)
        ? variableCreator(String(variable.val)).variable
        : variableCreator(variable.needsPx ? `${variable.val}px` : variable.val).variable
    // Hash themeKey in case it has invalid chars too
    const name = simpleHash(themeKey, 40)
    if (name !== themeKey) keys[name] = themeKey
    if (!variable.needsPx && typeof variable.val === 'number')
      numbers[name] = variable.val
    vars += `${themeVarName(themeKey)}:${value};`
  }

  // CSSOM loses declaration order, authored keys and primitive types.
  // Only serialize information the normal CSS declarations cannot carry.
  if (props.defaultName || Object.keys(numbers).length || Object.keys(keys).length) {
    const data = { first: props.defaultName, keys, numbers }
    vars += `--_tm_meta:"${encodeURIComponent(JSON.stringify(data))}";`
  }

  const contrastRules: string[] = []
  if (config.highContrastThemes) {
    // In a configured layer the contrast selector already wins. A legacy
    // unlayered theme needs a priority override only for the requested tokens.
    const priority = process.env.THESTRALUI_CSS_LAYER ? '' : '!important'
    const groups = new Map<string, string[]>()
    for (const name of props.names) {
      const values = getHighContrastValues(name, config.highContrastThemes)
      const parts = name.split('_')
      const scopes = parts.map((_, i) => config.themes?.[parts.slice(0, i + 1).join('_')])
      let declarations = ''
      for (const [key, target] of Object.entries(values)) {
        if (key === target) continue
        const value =
          theme[target] ||
          config.variables?.[target] !== undefined ||
          scopes.some((scope) => scope?.[target] !== undefined)
            ? `var(${themeVarName(target)})`
            : target
        declarations += `${themeVarName(key)}:${value}${priority};`
      }
      if (!declarations) continue
      const names = groups.get(declarations)
      if (names) names.push(name)
      else groups.set(declarations, [name])
    }
    for (const [declarations, names] of groups) {
      // Aliases that share their palette and contrast overrides can keep one
      // selector list. The nested query inherits each explicit and implicit
      // scheme scope from the regular rule.
      if (names.length > 1 && names.length === props.names.length) {
        return renderThemeRules(props, vars + wrapContrast(declarations))
      }
      const scoped = renderThemeRules(
        { ...props, names, themeName: names[0] },
        declarations,
        true
      )
      contrastRules.push(wrapContrast(scoped.join('')))
    }
  }
  return [...renderThemeRules(props, vars), ...contrastRules]

  function wrapContrast(content: string) {
    const media = `@media(prefers-contrast:more){${content}}`
    return process.env.THESTRALUI_CSS_LAYER ? media : `@layer thestralui{${media}}`
  }

  function renderThemeRules(
    props: ThemeCSSProps,
    vars: string,
    contrast = false
  ): string[] {
    const cssRuleSets: string[] = []
    const { config, themeName, theme, names } = props
    const whitespace = !isProd && process.env.NODE_ENV === 'development' ? ' ' : ''
    const mediaIndent = !isProd && process.env.NODE_ENV === 'development' ? '\n    ' : ''
    const mediaClose = !isProd && process.env.NODE_ENV === 'development' ? '\n  ' : ''
    const hasDarkLight =
      props.hasDarkLight ??
      (config.themes && ('light' in config.themes || 'dark' in config.themes))
    const CNP = `.${THEME_CLASSNAME_PREFIX}`
    const isDarkBase = themeName === 'dark'
    const isLightBase = themeName === 'light'
    const baseSelectors = names.map((name) => `${CNP}${name}`)
    const selectorsSet = new Set(isDarkBase || isLightBase ? baseSelectors : [])

    // The full resolved name is authoritative. `:not(#t_theme_full_name)` is
    // an always-matching specificity anchor: a bounded relative selector for
    // another scheme can also match through intervening Theme scopes, but it
    // must never override this exact name. The relative family below remains
    // only for markup emitted by older runtimes/extractors that lacks the full
    // class. It can go once mixed-version and previously extracted markup no
    // longer need that class-shape compatibility.
    for (const name of names) {
      selectorsSet.add(`${CNP}${name}:not(#t_theme_full_name)`)
    }

    // since we dont specify dark/light in classnames we have to do an awkward specificity war
    // hardcoded to support 2 levels of nesting (e.g. light > dark or dark > light)
    if (hasDarkLight) {
      for (const subName of names) {
        // identical themes dedupe into one canonical name, and an alias can carry
        // the opposite scheme to the name it deduped into: light_inverse IS dark,
        // so it arrives here under themeName "dark". its own prefix therefore
        // decides its scheme, and the base only answers for an unprefixed name.
        // reading the base first pointed every cross-scheme alias at the wrong
        // parent, which silently made <Theme name="inverse"> a no-op.
        const prefix = /^(dark|light)(?:_|$)/.exec(subName)?.[1]
        const scheme = prefix ?? (isDarkBase || isLightBase ? themeName : undefined)
        if (!scheme) {
          selectorsSet.add(CNP + subName)
          continue
        }

        const child = CNP + subName.replace(/^(dark|light)_/, '')
        const parent = CNP + scheme
        const otherParent = CNP + (scheme === 'dark' ? 'light' : 'dark')
        // Legacy markup can inherit its scheme directly or through the opposite scheme.
        const relative = parent + ' ' + (parent === child ? '' : child)
        selectorsSet.add(relative)
        selectorsSet.add(otherParent + ' ' + relative)
      }
    }

    const selectors = [...selectorsSet].sort(sortString)
    const authoredScheme = getAuthoredThemeScheme(theme)

    // A theme can be pinned to the document or used as a nested override.
    const selectorsString =
      selectors
        .map((x) => {
          const addTo = config.settings?.addThemeClassName
          if (addTo === 'html' && !x.includes(' ')) return `:root${x}, :root ${x}`
          const isOnRoot = isBaseTheme(x) && (addTo === 'html' || addTo === 'body')
          if (!isOnRoot) return `:root ${x}`
          return `${addTo === 'body' ? 'body' : ':root'}${x}`
        })
        .join(', ') +
      (contrast ? '' : `, .tm_xxt`) +
      (!contrast && authoredScheme
        ? `, ${themeSchemeSelectorPrefix}${authoredScheme}`
        : '')

    const css = `${selectorsString}${whitespace}{${vars}}`
    cssRuleSets.push(css)

    if (getSetting('shouldAddPrefersColorThemes')) {
      // inside a media block the root carries no theme class, so the leading
      // `.t_light `/`.t_dark ` is stripped and the block itself stands in for it.
      // a theme reached under BOTH roots therefore has to emit into both blocks:
      // light_inverse dedupes into dark, so the dark values it holds are what an
      // implicitly-light root must serve, while dark's own values serve the dark
      // one. keying the whole set off themeName dropped one of the two.
      for (const baseName of schemes) {
        const lessSpecificSelectors = selectors
          .map((selector) => {
            const root = schemeRoot.exec(selector)
            if (!root) return selector.trim()
            if (root[1] !== baseName) return ''
            if (selector === CNP + baseName) return ':root'
            const relative = selector.slice(root[0].length).trim()
            // Inherited themes carry every prefix on the same element. A
            // deduplicated child can precede its parent in the sheet, so
            // match that hierarchy as well as legacy single-class markup.
            if (!relative.startsWith(CNP) || relative.includes(' ')) return relative
            let hierarchy = ''
            for (let i = CNP.length; i < relative.length; i++) {
              if (relative[i] === '_') hierarchy += relative.slice(0, i)
            }
            return hierarchy ? `${relative}, ${hierarchy}${relative}` : relative
          })
          .filter(Boolean)
          .join(', ')

        if (!lessSpecificSelectors) continue

        // only emit body background/color for base themes, not every sub-theme,
        // and only for the scheme this theme actually grounds
        let bodyRulesString = ''
        if (!contrast && themeName === baseName) {
          const bgString = theme.background
            ? `background:${variableToString(theme.background)};`
            : ''
          const fgString = theme.color ? `color:${variableToString(theme.color)}` : ''
          bodyRulesString =
            bgString || fgString ? `body{${bgString}${fgString}}${mediaIndent}` : ''
        }

        cssRuleSets.push(
          `@media(prefers-color-scheme:${baseName}){${mediaIndent}${bodyRulesString}${lessSpecificSelectors}${whitespace}{${vars}}${mediaClose}}`
        )
      }
    }

    const selectionStyles = getSetting('selectionStyles')
    if (selectionStyles && !contrast) {
      const rules = selectionStyles(theme as any)
      if (rules) {
        const selectionSelectors = baseSelectors.map((s) => `${s} ::selection`).join(', ')
        const styles = Object.entries(rules)
          .flatMap(([k, v]) =>
            v
              ? `${k === 'backgroundColor' ? 'background' : k}:${variableToString(v)}`
              : []
          )
          .join(';')
        if (styles) {
          const css = `${selectionSelectors}{${styles}}`
          cssRuleSets.push(css)
        }
      }
    }

    return cssRuleSets
  }
}

const isBaseTheme = (selector: string) => schemeRoot.test(selector)
