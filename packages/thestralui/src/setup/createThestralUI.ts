import { getNativeCapabilities } from './constants/controlCapabilities'
import {
  getConfigMaybe,
  runtime,
  setConfig,
  setTokens,
} from '@thestralui/ui/styling/config'
import type { DeepVariableObject } from '@thestralui/ui/styling/createVariables'
import { createVariables } from '@thestralui/ui/styling/createVariables'
import { configureNativeStyleEngine } from './styling/helpers/nativeStyleEngine'
import { defaultAnimationDriver } from './motion/defaultAnimationDriver'
import { resolveAnimationDriver } from '@thestralui/ui/styling/motion/resolveAnimationDriver'
import { defaultSizing } from '@thestralui/ui/styling/resolveSizing'
import {
  buildCSSRuleSets,
  createFontCSS,
  createThemeCSS,
  createTokenCSS,
  getCSS as getCSSHelper,
  type GetCSSState,
} from './styling/helpers/createDesignSystem'
import { scanAllSheets, getCSSState } from './styling/helpers/insertStyleRule'
import { proxyThemesToParents } from '@thestralui/ui/styling/theme/proxyThemeToParents'
import {
  addHighContrastThemes,
  copyAuthoredThemeScheme,
  ensureThemeVariable,
  getAuthoredThemeScheme,
} from '@thestralui/ui/styling/theme/themes'
import { mergeConfigVariablesIntoTheme } from '@thestralui/ui/styling/theme/configVariables'
import { initializeMedia } from '@thestralui/ui/styling/media/useMedia'
import { parseFont, registerFontVariables } from '@thestralui/ui/styling/insertFont'
import type {
  CreateThestralUIProps,
  AnimationDriverLike,
  AnimationsConfigObject,
  DedupedTheme,
  DedupedThemes,
  GenericFont,
  GetCSS,
  InferThestralUIConfig,
  ThestralUIInternalConfig,
  ThemeParsed,
  TokensParsed,
} from '@thestralui/ui/styling/types/types'

const isProd = process.env.NODE_ENV === 'production'

/**
 * Determines if a token category should have px units added.
 * Following the principle: only add px to predefined categories that need them.
 * Custom categories default to unitless.
 */
// css keywords are case-insensitive, so the rejection is too
const reservedCssIdentsLower: ReadonlySet<string> = new Set([
  'inherit',
  'initial',
  'unset',
  'revert',
  'none',
  'auto',
  'transparent',
  'currentcolor',
])

// every built-in category whose values are bare numbers standing for a CSS
// length. a unitless length is invalid CSS outside quirks mode, so the browser
// drops the whole declaration: `width:var(--c-width-10)` against
// `--c-width-10:40` leaves the element at auto width, silently. the tailwind
// coverage work added the width/inline-size/flex-basis/outline/perspective
// scales without adding them here, which made every one of those tokens a no-op
// on web.
// zIndex is unitless by definition, and color/boxShadow hold strings (which
// variableToCSS passes through untouched), so none of them belong here. custom
// categories still default to unitless.
const UNIT_CATEGORIES: ReadonlySet<string> = new Set([
  'size',
  'space',
  'radius',
  'width',
  'minWidth',
  'maxWidth',
  'inlineSize',
  'minInlineSize',
  'maxInlineSize',
  'flexBasis',
  'borderWidth',
  'outlineWidth',
  'outlineOffset',
  'perspective',
])

function shouldTokenCategoryHaveUnits(category: string): boolean {
  return UNIT_CATEGORIES.has(category)
}

// code optimizers were causing issues by not calling both of these as esbuild had compiled them
// pulling them into a single initializeThestralUIConfig to prevent that
function initializeThestralUIConfig(config: ThestralUIInternalConfig) {
  setConfig(config)
  if (process.env.THESTRALUI_TARGET === 'native') {
    const settings = getConfigMaybe()?.settings
    const design = settings?.design
    let choice
    if (typeof design === 'object') {
      const { platform } = getNativeCapabilities()
      if (platform !== 'web') choice = design[platform]
    } else {
      choice = design
    }
    // Snapshot just this device's choice. The caller can reuse or mutate the input map.
    const systemUi = (runtime().systemUi ??= {})
    systemUi.nativeDesign = choice === undefined ? undefined : choice === 'native'
    configureNativeStyleEngine(settings?.nativeStyleEngine !== false)
  }
  initializeMedia(config)
}

export function installThestralUIConfig(config: ThestralUIInternalConfig) {
  setTokens(config.tokensParsed)
  initializeThestralUIConfig(config)
  return config
}

function createParsedTokens(tokensIn: CreateThestralUIProps['tokens']): TokensParsed {
  const parsed: Record<string, any> = createVariables(tokensIn || {})
  for (const category of ['color', 'space', 'size', 'radius', 'zIndex'] as const) {
    parsed[category] ||= {}
  }
  return parsed as TokensParsed
}

function isNamesOnlyThemeProjection(
  themes: Record<string, Record<string, unknown>>
): boolean {
  const names = Object.keys(themes)
  if (names.length === 0) return false

  return names.every((name) => {
    const theme = themes[name]
    if (!theme || typeof theme !== 'object') return false
    const variables = Object.keys(theme)
    return variables.length > 0 && variables.every((key) => theme[key] === undefined)
  })
}

// The generic preserves theme and token literals, but would otherwise allow a
// misspelled platform alongside a valid key in a design map.
type CheckDesign<Conf> = Conf extends { settings: { design: infer D extends object } }
  ? { settings: { design: Record<Exclude<keyof D, 'ios' | 'android'>, never> } }
  : unknown

export function createThestralUI<Conf extends CreateThestralUIProps>(
  configIn: Conf & CheckDesign<Conf>
): InferThestralUIConfig<Conf> {
  // Zero-runtime mode: config parsing and CSS generation run in the separate
  // 'full' evaluation environment that produces the owned CSS artifact, so
  // reaching this from a zero client graph means a config reference survived
  // compilation. Reference erasure is what removes the module; this throw is the
  // loud secondary failure and the seam Vite and webpack fold the body at. The
  // full `process.env` comparison is written out here on purpose.
  if (process.env.THESTRALUI_RUNTIME === 'zero') {
    throw new Error(
      process.env.NODE_ENV === 'production'
        ? '❌ Error 007'
        : `[thestralui zero-runtime] createThestralUI ran in a zero-runtime graph. Config parsing and CSS generation happen at build time in this mode and the bundler loads the generated CSS artifact. Remove the client config reference or make this entry full-runtime.`
    )
  }

  // ensure variables
  const tokensParsed = createParsedTokens(configIn.tokens)
  const tokens = tokensParsed

  if (configIn.tokens) {
    for (const cat in tokens) {
      const tokenCat = tokens[cat]
      for (const key in tokenCat) {
        // determinism rule: CSS-wide keywords are reserved, so a token by one
        // of these names is unreachable (the resolver short-circuits reserved
        // idents before any lookup) and would silently render the CSS keyword
        if (reservedCssIdentsLower.has(key.toLowerCase())) {
          throw new Error(
            process.env.NODE_ENV === 'production'
              ? `Reserved token: ${cat}.${key}`
              : `Token tokens.${cat}.${key} takes a reserved CSS-wide keyword name. These always resolve as literal CSS ("${key.toLowerCase()}"), so this token could never be referenced. Rename it.`
          )
        }
      }
    }
    setTokens(tokensParsed)
  }

  let foundThemes: DedupedThemes | undefined
  if (configIn.themes) {
    const noThemes = Object.keys(configIn.themes).length === 0
    const namesOnlyThemes = isNamesOnlyThemeProjection(configIn.themes)
    if (noThemes || namesOnlyThemes) {
      // A names-only client projection keeps the grammar/config revision
      // deterministic while the CSS remains authoritative for actual values.
      // This holds with an output CSS artifact too: that artifact is exactly
      // the CSS an empty-themes client hydrates from.
      foundThemes = scanAllSheets(true, tokensParsed)
    }
  }

  let fontSizeTokens: Set<string> | null = null
  let fontsParsed:
    | {
        [k: string]: DeepVariableObject<GenericFont<string>>
      }
    | undefined

  if (configIn.fonts) {
    const fontTokens = Object.fromEntries(
      Object.entries(configIn.fonts).map(([k, v]) => {
        return [k, createVariables(v, 'f', true)]
      })
    )

    fontsParsed = (() => {
      const res = {} as typeof fontTokens
      for (const familyName in fontTokens) {
        const font = fontTokens[familyName]
        const fontParsed = parseFont(font)
        res[familyName] = fontParsed
        if (!fontSizeTokens && fontParsed.size) {
          fontSizeTokens = new Set(Object.keys(fontParsed.size))
        }
      }
      return res!
    })()
  }

  const settingsIn = { ...configIn.settings }
  // Legacy token defaults must not leak into settings.
  Reflect.deleteProperty(settingsIn, 'defaultSize')
  Reflect.deleteProperty(settingsIn, 'defaultTokens')
  const defaultFontSetting = configIn.settings?.defaultFont
  const defaultFont = defaultFontSetting
  const defaultFontToken =
    (defaultFont
      ? defaultFont
      : fontsParsed?.body
        ? 'body'
        : Object.keys(fontsParsed || {})[0]) || ''
  if (defaultFont && !fontsParsed?.[defaultFontToken]) {
    throw new Error(
      process.env.NODE_ENV === 'production'
        ? `Missing font: ${defaultFontToken}`
        : `settings.defaultFont points to missing font "${defaultFontToken}". Configure fonts.${defaultFont} or choose an existing default.`
    )
  }

  const themeConfig = (() => {
    // CSS generation (tree-shaken when THESTRALUI_DID_OUTPUT_CSS is set)
    const declarations = createTokenCSS(tokens as any, shouldTokenCategoryHaveUnits)
    const fontDeclarations = createFontCSS(fontsParsed, registerFontVariables)
    const cssRuleSets = buildCSSRuleSets(declarations, fontDeclarations, defaultFontToken)

    let themesIn: Record<string, Record<string, unknown>> = configIn.themes ?? {}
    let dedupedThemes =
      foundThemes ?? getThemesDeduped(themesIn, tokensParsed, configIn.variables)
    const themes = proxyThemesToParents(dedupedThemes, Object.keys(themesIn))
    if (configIn.highContrastThemes) {
      addHighContrastThemes(themes, configIn.highContrastThemes)
    }

    // Edits apply to authored declarations. Expanding an already resolved
    // palette would turn inherited values and computed aliases into overrides.
    const batches = new Map<string, Set<string>>()
    if (foundThemes) {
      themesIn = Object.fromEntries(
        foundThemes.flatMap(({ names, theme }) => names.map((name) => [name, theme]))
      )
    }
    return {
      themes,
      cssRuleSets,
      prepareThemes(
        edits: { name: string; theme: Record<string, unknown> }[],
        update: boolean,
        batch?: string
      ) {
        const sources = { ...themesIn }
        const names = new Set(edits.map(({ name }) => name))
        if (batch) {
          for (const name of batches.get(batch) ?? []) {
            if (!names.has(name)) delete sources[name]
          }
        }
        for (const { name, theme } of edits) {
          const previous = update && sources[name]
          const source = previous ? { ...previous, ...theme } : { ...theme }
          const schemeSource = getAuthoredThemeScheme(theme) ? theme : previous || theme
          sources[name] = copyAuthoredThemeScheme(source, schemeSource)
        }
        const parsed = getThemesDeduped(sources, tokensParsed, configIn.variables)
        const expanded = proxyThemesToParents(parsed, Object.keys(sources))
        if (configIn.highContrastThemes) {
          addHighContrastThemes(expanded, configIn.highContrastThemes)
        }
        const raw: Record<string, ThemeParsed> = {}
        for (const group of parsed) {
          for (const name of group.names) if (names.has(name)) raw[name] = group.theme
        }
        return {
          raw,
          expanded,
          commit() {
            themesIn = sources
            dedupedThemes = parsed
            if (batch) batches.set(batch, names)
            config.themeConfig.themes = expanded
            config.themes = expanded
          },
        }
      },
      getThemeRulesSets() {
        return createThemeCSS(dedupedThemes, configIn, tokensParsed.color)
      },
    }
  })()

  // Keep track of user-provided shorthands separately
  const userShorthands = configIn.shorthands || {}

  // Merge built-in shorthands with user shorthands (user takes precedence)
  const shorthands = { ...builtinShorthands, ...userShorthands }

  const session: GetCSSState = { static: null }
  const getCSS: GetCSS = (opts = {}) => {
    return getCSSHelper(themeConfig, opts, getCSSState(session))
  }

  const getNewCSS: GetCSS = (opts) => getCSS({ ...opts, sinceLastCall: true })

  // Text inherits font from root via CSS, no need for default fontFamily
  // only explicit fontFamily prop should add font_* class

  // normalize multi-driver animation config to default driver
  // supports format: { default: motionDriver, css: cssDriver }
  // stores full config in animationDrivers for component-level selection via animatedBy
  const inputAnimations = configIn.animations
  const resolvedDriver = resolveAnimationDriver(inputAnimations)
  // multi-driver when resolveAnimationDriver extracted .default (returned different ref)
  const isMultiDriver = resolvedDriver !== null && resolvedDriver !== inputAnimations
  let animationDrivers: Record<string, AnimationDriverLike | null> | undefined
  if (isMultiDriver) {
    animationDrivers = {}
    for (const name in inputAnimations) {
      animationDrivers[name] = resolveAnimationDriver(
        (inputAnimations as AnimationsConfigObject)[name]
      )
    }
  }

  const config: ThestralUIInternalConfig = {
    fonts: {},
    onlyAllowShorthands: false,
    fontLanguages: [],
    media: {},
    ...configIn,
    // normalized animations (resolved from multi-driver format if needed)
    animations: resolvedDriver ?? defaultAnimationDriver,
    animationDrivers,
    settings: settingsIn,
    sizing: { ...defaultSizing, ...configIn.sizing },
    tokens: tokens as any,
    // vite made this into a function if it wasn't set
    shorthands,
    userShorthands,
    inverseShorthands: shorthands
      ? Object.fromEntries(Object.entries(shorthands).map(([k, v]) => [v, k]))
      : {},
    themes: themeConfig.themes as any,
    fontsParsed: fontsParsed || {},
    themeConfig,
    tokensParsed: tokensParsed as any,
    parsed: true,
    getNewCSS,
    getCSS,
    defaultFont,
    fontSizeTokens: fontSizeTokens || new Set(),
    defaultFontToken,
  }

  initializeThestralUIConfig(config)

  if (!isProd && process.env.NODE_ENV === 'development') {
    if (process.env.DEBUG?.startsWith('../entries/index')) {
      console.info('ThestralUI config:', config)
    }
  }

  return config as any
}

// dedupes the themes if given them via JS config
function getThemesDeduped(
  themes: Record<string, Record<string, unknown>>,
  tokensParsed: TokensParsed,
  variables?: CreateThestralUIProps['variables']
): DedupedThemes {
  const dedupedThemes: DedupedThemes = []
  const existing = new Map<string, DedupedTheme>()

  // keep base themes first so inverse aliases share their declaration blocks
  const sortedThemeNames = Object.keys(themes).sort((a, b) => {
    const aIsBase = a === 'light' || a === 'dark'
    const bIsBase = b === 'light' || b === 'dark'
    return aIsBase === bIsBase ? a.localeCompare(b) : aIsBase ? -1 : 1
  })

  // first, de-dupe and parse them
  for (const themeName of sortedThemeNames) {
    const rawTheme = themes[themeName]

    // dont force referential equality but may need something more consistent than JSON.stringify
    const scheme = getAuthoredThemeScheme(rawTheme)
    // A base palette also owns its scheme-specific config variables. Sparse
    // children instead inherit those variables from their own parent.
    const variant =
      variables && !themeName.includes('_')
        ? (scheme ?? (themeName.startsWith('dark') ? 'dark' : 'light'))
        : ''
    const key = JSON.stringify([rawTheme, scheme, variant])

    // if existing, avoid
    const e = existing.get(key)
    if (e) {
      e.names.push(themeName)
      continue
    }

    // ensure each theme object unique for dedupe
    // is ThemeParsed because we call ensureThemeVariable
    // color tokens are spread first as fallbacks, theme values take precedence
    const theme = { ...tokensParsed.color, ...rawTheme } as any as ThemeParsed

    // parse into variables
    for (const key in theme) {
      // make sure properly names theme variables
      ensureThemeVariable(theme, key)
    }

    copyAuthoredThemeScheme(theme, rawTheme)

    // custom variables merge into base themes only; sub-themes inherit them
    // via proxyThemesToParents (native) and the CSS cascade (web), so a
    // a ThemeUpdate patch survives sub-theme switches below it
    if (variables && !themeName.includes('_')) {
      mergeConfigVariablesIntoTheme(theme as any, themeName, variables, tokensParsed)
    }

    // set deduped
    const deduped: DedupedTheme = {
      names: [themeName],
      theme,
    }
    dedupedThemes.push(deduped)
    existing.set(key, deduped)
  }

  return dedupedThemes
}

// Built-in shorthands used internally for short classname generation
const builtinShorthands = {
  bblr: 'borderBottomLeftRadius',
  bbrr: 'borderBottomRightRadius',
  bbs: 'borderBottomStyle',
  bls: 'borderLeftStyle',
  brc: 'borderRightColor',
  brs: 'borderRightStyle',
  brw: 'borderRightWidth',
  bs: 'borderStyle',
  btc: 'borderTopColor',
  btlr: 'borderTopLeftRadius',
  btrr: 'borderTopRightRadius',
  bts: 'borderTopStyle',
  btw: 'borderTopWidth',
  bw: 'borderWidth',
  bxs: 'boxSizing',
  bxsh: 'boxShadow',
  col: 'color',
  cur: 'cursor',
  dsp: 'display',
  fb: 'flexBasis',
  fd: 'flexDirection',
  ff: 'fontFamily',
  fs: 'fontSize',
  fst: 'fontStyle',
  fw: 'fontWeight',
  fwr: 'flexWrap',
  // height: 'h',
  lh: 'lineHeight',
  ls: 'letterSpacing',
  o: 'opacity',
  ov: 'overflow',
  ox: 'overflowX',
  oy: 'overflowY',
  pe: 'pointerEvents',
  pos: 'position',
  td: 'textDecorationLine',
  tr: 'transform',
  tt: 'textTransform',
  va: 'verticalAlign',
  wb: 'wordBreak',
  // width: 'w',
  ws: 'whiteSpace',
  ww: 'wordWrap',
} as const
