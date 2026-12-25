import { webPressTarget as pressTarget } from './pressTarget'
import { isWeb } from '@thestralui/constants'
import type { CreateThestralUIProps, Variable } from '../types'
import {
  getAutoVariableCSS,
  getVariableGeneration,
  registerCSSVariable,
  variableToCSS,
} from './registerCSSVariable'
import { getConfigMaybe } from '../config'
import { htmlResetCSS } from '../dom/htmlReset'
import { getSharedThemeCSSRule, getThemeCSSRules } from './getThemeCSSRules'
import { getAllRules, wrapStyleRules } from './insertStyleRule'

const isProd = process.env.NODE_ENV === 'production'

type ThemeConfig = {
  cssRuleSets: string[]
  getThemeRulesSets: () => string[]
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

/**
 * Generates CSS for fonts
 */
export function createFontCSS(
  fontsParsed: Record<string, any> | undefined,
  registerFontVariables: (fontParsed: any) => string[]
): Record<
  string,
  { name: string; declarations: string[]; language?: string; fontParsed: any }
> {
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
    const fontDeclarations: Record<
      string,
      { name: string; declarations: string[]; language?: string; fontParsed: any }
    > = {}

    if (!fontsParsed) return fontDeclarations

    const sortedFontKeys = Object.keys(fontsParsed).sort()
    for (const key of sortedFontKeys) {
      const fontParsed = fontsParsed[key]
      const [name, language] = key.includes('_') ? key.split('_') : [key]
      const fontVars = registerFontVariables(fontParsed)
      fontDeclarations[key] = {
        name,
        declarations: fontVars,
        language,
        fontParsed,
      }
    }

    return fontDeclarations
  }
  return {}
}

function getWebPressSelectionCSS() {
  // Match inline declarations in compact HTML and CSSOM output.
  const declarations = ['user-select:text', 'user-select: text'].flatMap((value) => [
    `[style^="${value}" i]`,
    `[style*=";${value}" i]`,
    `[style*="; ${value}" i]`,
  ])
  const text = `:is(${declarations.join(',')})`
  const selectionOrigin = `:is(input,textarea,[contenteditable]:not([contenteditable=false]),.is_Text,${text}):active`

  // WebKit uses the inherited prefixed value for a drag. Keep raw inline spans
  // in one selection box beside controls, and give the empty hit area no line
  // box of its own for WebKit to place a caret in when dragging past the edge.
  // During an ordinary press, let nearby notes inherit their host's selection
  // setting. Otherwise inline user-select:text lets WebKit start a range there.
  return `@layer thestralui {
@supports (-webkit-nbsp-mode: space) {
  :where(${pressTarget} ${text}) { -webkit-user-select: text; }
  :where(${pressTarget} span${text}) { display: inline-block; }
  :where(${pressTarget})::before { display: grid; }
  :where(:root:active:has(${pressTarget}:active):not(:has(${selectionOrigin})) ${pressTarget} ${text}) { -webkit-user-select: none; user-select: inherit !important; }
}
}`
}

/**
 * Builds CSS rulesets from declarations
 */
export function buildCSSRuleSets(
  declarations: string[],
  fontDeclarations: Record<
    string,
    { name: string; declarations: string[]; language?: string; fontParsed: any }
  >,
  defaultFontToken = ''
): string[] {
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
    const cssRuleSets: string[] = []
    const developmentWhitespace = !isProd && process.env.NODE_ENV === 'development'
    const sep = developmentWhitespace ? ' ' : ''

    function declarationsToRuleSet(decs: string[], selector = '') {
      return `:root${selector}${sep}{${sep}${[...decs].join(`;${sep}`)}${
        developmentWhitespace ? '\n' : ''
      }}`
    }

    // non-font tokens
    if (declarations.length) {
      cssRuleSets.push(declarationsToRuleSet(declarations))
    }

    // fonts - each font_* sets CSS variables
    const fontSelectors: string[] = []
    const sortedFontDeclarationKeys = Object.keys(fontDeclarations).sort()
    for (const key of sortedFontDeclarationKeys) {
      const { name, declarations, language = 'default' } = fontDeclarations[key]
      const fontSelector = `.font_${name}`
      fontSelectors.push(fontSelector)
      const localized =
        language !== 'default' ||
        sortedFontDeclarationKeys.some((key) => key.startsWith(`${name}_`))
      if (language === 'default') {
        const selector = localized
          ? ` ${fontSelector}`
          : ` ${fontSelector}, :root .t_lang-${name}-default ${fontSelector}`
        cssRuleSets.push(declarationsToRuleSet(declarations, selector))
      }
      // At equal specificity the nearest language boundary wins, including
      // a reset to the default face inside another language.
      if (localized) {
        cssRuleSets.push(
          `@scope (.t_lang-${name}-${language}) { :scope ${fontSelector} {${declarations.join(';')}} }`
        )
      }
    }

    // shared rule: all font_* classes + is_View apply font properties
    // this resets fonts on Views like React Native does; the declarations must
    // follow settings.defaultFont, never the sorted selector order
    if (fontSelectors.length) {
      const defaultFont = fontDeclarations[defaultFontToken]
      if (defaultFont?.fontParsed) {
        // These are defaults, so an atomic style prop must be able to override
        // them regardless of stylesheet insertion order.
        const sharedSelectors = `:where(${[...fontSelectors, '.is_View'].join(', ')})`
        cssRuleSets.push(`${sharedSelectors}${sep}{font-family:${sep}var(--f-family)}`)
      }
    }

    if (isWeb) cssRuleSets.push(getWebPressSelectionCSS())
    return cssRuleSets
  }
  return []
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

/**
 * Everything `getCSS` emits ahead of the runtime rules. It is a pure function of
 * the config, so a per-config slot holds it across calls and SSR stops
 * regenerating every theme's variable block per request. It is NOT hoisted to
 * `createThestralUI` time: generating theme rules is what mints auto variables, so
 * doing it eagerly would renumber them whenever a process builds more than one
 * config, and the point of this cache is that nothing about the output moves.
 */
type StaticCSS = {
  /** the variable generation these were built against */
  generation: number
  /** the config whose settings `getThemeCSSRules` read while building them */
  config: unknown
  /** keyed by separator and whether the theme rules are in the string */
  byKey: Map<string, string>
}

export type GetCSSState = {
  emitted?: Set<string>
  static: StaticCSS | null
}

// a request only ever asks for one or two shapes; anything past that is a caller
// passing separators it makes up, and dropping the lot just costs a rebuild
const MAX_STATIC_SHAPES = 8

const getStaticCSS = (
  themeConfig: ThemeConfig,
  separator: string,
  withThemes: boolean,
  state: GetCSSState
): string => {
  const key = withThemes ? separator : `\u0000${separator}`
  const config = getConfigMaybe()
  let cached = state.static

  if (
    !cached ||
    cached.generation !== getVariableGeneration() ||
    cached.config !== config
  ) {
    cached = { generation: getVariableGeneration(), config, byKey: new Map() }
    state.static = cached
  }

  const hit = cached.byKey.get(key)
  if (hit !== undefined) {
    return hit
  }

  // must run before getAutoVariableCSS: generating theme rules is what creates
  // the auto variables that block declares
  const themeRules = withThemes ? themeConfig.getThemeRulesSets().join(separator) : ''

  // auto-generated vars from theme values not in tokens
  const autoVariableCSS = getAutoVariableCSS()
  const autoVarCSS = autoVariableCSS ? `:root{${autoVariableCSS}}` : ''

  // notes:
  // @scope (.is_Text) to (.is_View) - inherit text styles in nested Text without View boundary
  // display: inline breaks css transform styles

  // !important or else random css easily overrides, the prop is absolute (local-first styling)
  const hideScrollBarsCSS = `._hsb-x::-webkit-scrollbar:horizontal { display: none !important; }
._hsb-y::-webkit-scrollbar:vertical { display: none !important; }
._hsb-x { scrollbar-width: none !important; }
._hsb-y { scrollbar-width: none !important; }`
  const pointerEventsCSS = `:where(._pe-boxonly)>* {pointer-events:none;}
:where(._pe-boxnone)>* {pointer-events:auto;}`

  const webTargetSize = 24
  const enabledTarget = `${pressTarget}:not(:disabled,[aria-disabled=true])`
  const editable = ':is(input,textarea,[contenteditable]:not([contenteditable=false]))'
  const hoveredTarget = `:where(${enabledTarget}:hover:not(:has(${pressTarget}:hover)))`
  const activeTarget = `:where(${enabledTarget}:active:not(:has(${pressTarget}:active)))`
  const baseDesignSystem = `._ovs-contain {overscroll-behavior:contain;}
.t_unmounted .is_View, .t_unmounted .is_Text, .t_unmounted .is_DOM { transition: none !important; }
:where(.is_View) { display: flex; align-items: stretch; flex-direction: column; flex-basis: auto; box-sizing: border-box; min-height: 0; min-width: 0; flex-shrink: 0; }
:where(.is_Text) { display: inline; box-sizing: border-box; word-wrap: break-word; white-space: pre-wrap; margin: 0; }
${htmlResetCSS}
@scope (.is_Text) to (.is_View) { :where(.is_Text) { white-space: inherit; word-wrap: inherit; } }
@layer thestralui {
:where(.t_sub_theme) { color: var(--${process.env.THESTRALUI_CSS_VARIABLE_PREFIX || ''}color); }
${pressTarget} { position: relative; isolation: isolate; }
:where(${pressTarget}:not(${editable})) { -webkit-user-select: none; user-select: none; }
:where(${pressTarget} ${editable}) { -webkit-user-select: text; user-select: text; }
@media (hover: hover) {
  ${hoveredTarget} { opacity: .88; }
  ${activeTarget}:where(:hover) { opacity: .72; }
}
@media (hover: none) {
  ${activeTarget} { opacity: .72; }
}
:where(${enabledTarget}):focus-visible { outline: 2px solid currentColor; }
:where(${pressTarget},input.is_View,textarea.is_View):focus-visible { outline-offset: -2px; }
:where(${pressTarget})::before { content: ''; position: absolute; inset: min(0px, calc(50% - ${webTargetSize / 2}px)); z-index: -1; }
@media (forced-colors: active) {
  :where(${pressTarget}):where([aria-selected=true],[aria-pressed=true])::after { content: ''; position: absolute; inset: 3px; border: 2px solid Highlight; border-radius: inherit; pointer-events: none; }
}
}
._dsp_contents {display:contents;}
._no_backdrop::backdrop {display: none;}
${pointerEventsCSS}
${hideScrollBarsCSS}`
  const designSystem = `${
    isProd || process.env.NODE_ENV === 'production'
      ? baseDesignSystem
          .replaceAll(' {', '{')
          .replaceAll('{ ', '{')
          .replaceAll(': ', ':')
          .replaceAll('; ', ';')
          .replaceAll(';}', '}')
          .replaceAll('\n', '')
      : baseDesignSystem
  }
${autoVarCSS}
${themeConfig.cssRuleSets.join(separator)}`

  const css = `${designSystem}\n${themeRules}\n`

  // generating theme rules is what mints auto variables, so the generation this
  // was built against is the one standing now, not the one read on the way in
  if (cached.generation !== getVariableGeneration()) {
    cached = { generation: getVariableGeneration(), config, byKey: new Map() }
    state.static = cached
  }
  if (cached.byKey.size >= MAX_STATIC_SHAPES) {
    cached.byKey.clear()
  }
  cached.byKey.set(key, css)

  return css
}

/**
 * Gets all generated CSS - design system + runtime styles
 */
export function getCSS(
  themeConfig: ThemeConfig,
  opts: {
    separator?: string
    sinceLastCall?: boolean
    exclude?: 'themes' | 'design-system' | string | null
  } = {},
  state: GetCSSState
): string {
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS && process.env.THESTRALUI_TARGET === 'web') {
    const { separator = '\n', sinceLastCall, exclude } = opts

    if (sinceLastCall && state.emitted) {
      const emitted = state.emitted
      const newRules = getAllRules().filter((rule) => !emitted.has(rule))
      for (const rule of newRules) emitted.add(rule)
      return wrapStyleRules(newRules.join(separator))
    }
    state.emitted = new Set(sinceLastCall ? getAllRules() : [])

    const runtimeStyles = getAllRules().join(separator)

    if (exclude === 'design-system') {
      return wrapStyleRules(runtimeStyles)
    }

    return wrapStyleRules(
      `${getStaticCSS(themeConfig, separator, !exclude, state)}${runtimeStyles}`
    )
  }
  return ''
}
