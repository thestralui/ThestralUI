import { reservedThemeProps } from '@thestralui/core/theme/reservedThemeProps'
import { simpleHash } from '@thestralui/core/style/hash'
import { platformMatches } from '../../runtime/environment'
import {
  grammarPlatformNames,
  isRootThemeName,
  modifierKindPlatform,
  modifierKindTheme,
  reduceFlatValueIdentity,
  type ClauseIdentityErrorCode,
  type ClauseIdentityHandler,
} from '../../runtime/grammar'
import { getSetting } from '../config'
import { getConfigRevisionState, type ConfigRevisionState } from '../grammarConfig'
import {
  getCycleDroppedKeys,
  getThemeBucketNames,
  getThemedBucketNames,
  getThemeKeySet,
  serializeInlineValue,
  warnOnUnknownThemeBucket,
  type InlineValues,
} from './inlineTheme'
import { findVariableToken, isUnitlessVariableKey } from './variableValue'
import { warnOnce } from '../../runtime/warnOnce'
import type { ThestralUIInternalConfig, VariableValIn } from '../types/types'

export {
  getInlineValuesKey,
  getMergedInlineTheme,
  getThemeKeySet,
  type InlineValues,
} from './inlineTheme'

const isProd = process.env.NODE_ENV === 'production'

const cssVariablePrefix = process.env.THESTRALUI_CSS_VARIABLE_PREFIX || ''

// theme-key custom property reference, matching the declaration side in
// getThemeCSSRules (simpleHash(themeKey, 40))
const themeKeyVar = (key: string) => `var(--${cssVariablePrefix}${simpleHash(key, 40)})`

/**
 * Resolves one `<ThemeUpdate>` value to a CSS value string.
 * References emit var() so they stay live in the cascade; literals serialize
 * with the same unit rule numeric style props use (px unless unitless key).
 * Configured names resolve first; a lookup miss stays literal.
 */
export function resolveVariableValueToCSS(
  key: string,
  value: VariableValIn,
  conf: ThestralUIInternalConfig
): string | undefined {
  if (typeof value === 'number') {
    return isUnitlessVariableKey(key) ? `${value}` : `${value}px`
  }
  if (typeof value === 'object' && value && 'needsPx' in value) {
    return `${value.val}px`
  }
  if (typeof value !== 'string') {
    return
  }
  const name = value

  // theme keys and config-declared custom variables
  if (getThemeKeySet(conf).has(name)) {
    const ref = themeKeyVar(name)
    if (isUnitlessVariableKey(key) !== isUnitlessVariableKey(name)) {
      // Only convert numeric references. Color and string aliases are live
      // custom properties even when their key happens to end in a unit name.
      for (const palette in conf.themes) {
        const source = conf.themes[palette][name]
        if (!source) continue
        if (typeof source.val !== 'number') break
        return isUnitlessVariableKey(key) ? `calc(${ref} / 1px)` : `calc(${ref} * 1px)`
      }
    }
    return ref
  }

  const token = findVariableToken(conf.tokensParsed, name)
  if (token) {
    return token.variable
  }
  return value
}

type VariablesCSS = {
  identifier: string
  rules: string[]
}

type ResolvedDeclarations = [key: string, cssValue: string][]

const resolveDeclarations = (
  valuesIn: InlineValues['values'],
  conf: ThestralUIInternalConfig,
  skip?: Set<string> | null
): ResolvedDeclarations => {
  const out: ResolvedDeclarations = []
  if (!valuesIn) return out
  const values = valuesIn as Record<string, VariableValIn>
  const keySet = getThemeKeySet(conf)
  for (const key of Object.keys(values).sort()) {
    const value = values[key]
    if (value == null) continue
    if (skip?.has(key)) continue
    if (!keySet.has(key)) {
      warnOnce(
        `unknown:${key}`,
        `Theme inline value: "${key}" is not a theme key or config-declared variable (createThestralUI({ variables })) — dropping. Native can't resolve undeclared keys, so declaring it keeps platforms in sync.`
      )
      continue
    }
    const cssValue = resolveVariableValueToCSS(key, value, conf)
    if (cssValue !== undefined) {
      out.push([key, cssValue])
    }
  }
  return out
}

const toDeclarationBlock = (declarations: ResolvedDeclarations) =>
  declarations
    .map(([key, value]) => `--${cssVariablePrefix}${simpleHash(key, 40)}:${value};`)
    .join('')

const rulesCache = new Map<string, VariablesCSS>()

/**
 * Builds the deterministic identifier and CSS rules for `<ThemeUpdate>` values.
 * Identifier is a pure function of the resolved declarations so SSR and
 * client agree, and a build-time extractor can precompute it.
 *
 * The themes map emits each bucket under its theme-class scope. dark/light
 * buckets keep the scheme strategy (two levels of light/dark inversion plus
 * the prefers-color-scheme fallback, matching getThemeCSSRules); other names
 * scope by plain theme class.
 */
export function getVariablesCSSRules(
  props: InlineValues,
  conf: ThestralUIInternalConfig
): VariablesCSS | null {
  const cycleDropped = getCycleDroppedKeys(props)
  const themes = props.themes as
    | Record<string, InlineValues['values'] | undefined>
    | undefined

  const base = resolveDeclarations(props.values, conf, cycleDropped)
  const dark = resolveDeclarations(themes?.dark, conf, cycleDropped)
  const light = resolveDeclarations(themes?.light, conf, cycleDropped)

  // non-scheme buckets, sorted: later rules win equal-specificity ties, so
  // within a prefix chain (blue, blue_surface1) the more specific name wins
  const themed: [string, ResolvedDeclarations][] = []
  for (const name of getThemedBucketNames(props.themes)) {
    if (!isProd && process.env.NODE_ENV === 'development') {
      warnOnUnknownThemeBucket(name, conf)
    }
    const declarations = resolveDeclarations(themes![name], conf, cycleDropped)
    if (declarations.length) {
      themed.push([name, declarations])
    }
  }

  if (!base.length && !dark.length && !light.length && !themed.length) {
    return null
  }

  const prefersColorThemes = !!getSetting('shouldAddPrefersColorThemes')
  const payload = JSON.stringify([base, themed, dark, light, prefersColorThemes])

  const cached = rulesCache.get(payload)
  if (cached) return cached

  const identifier = `tvar_${simpleHash(payload, 'strict')}`
  // inline values patch named themes, so their selector family must meet or
  // exceed the theme rules' id-anchored specificity. keeping the same
  // always-matching anchor on the inline class raises the whole ladder while
  // preserving its base, themed, and scheme ordering.
  const cls = `.${identifier}:not(#t_theme_full_name)`
  const rules: string[] = []

  if (base.length) {
    rules.push(`:root ${cls} {${toDeclarationBlock(base)}}`)
  }

  // The palette can be on the document or a nested host. Inside @scope
  // selectors start at that host, so match it directly with :scope rather
  // than requiring a document ancestor inside the scope.
  for (const [name, declarations] of themed) {
    rules.push(
      `@scope (.t_${name}) to (.t_sub_theme:not(.t_${name})) { :scope.t_${name} ${cls} {${toDeclarationBlock(declarations)}} }`
    )
  }

  // A scheme inversion starts a new scope at any depth. An unrelated
  // named palette within that scheme still inherits scheme overrides.
  const schemeRule = (scheme: 'dark' | 'light') => {
    const opposite = scheme === 'dark' ? 'light' : 'dark'
    const declarations = scheme === 'light' ? light : dark
    return `@scope (.t_${scheme}) to (.t_${opposite}) { :scope.t_${scheme} ${cls} {${toDeclarationBlock(declarations)}} }`
  }

  if (light.length) {
    rules.push(schemeRule('light'))
  }
  if (dark.length) {
    rules.push(schemeRule('dark'))
  }

  // when the app relies on prefers-color-scheme with no explicit root class,
  // scheme values apply via media query at base-rule specificity (1,2,0),
  // after the base rule so they win the tie; explicit classes (1,3,0+) win over
  // the media rule in both directions
  if (prefersColorThemes) {
    if (light.length) {
      rules.push(
        `@media (prefers-color-scheme:light){ :root ${cls}:not(:where(.t_light, .t_dark) *) {${toDeclarationBlock(light)}}}`
      )
    }
    if (dark.length) {
      rules.push(
        `@media (prefers-color-scheme:dark){ :root ${cls}:not(:where(.t_light, .t_dark) *) {${toDeclarationBlock(dark)}}}`
      )
    }
  }

  const result = { identifier, rules }
  if (rulesCache.size >= 10_000) {
    rulesCache.clear()
  }
  rulesCache.set(payload, result)
  return result
}

// ---- flat theme-value props: <ThemeUpdate background-hover="blue-4 dark:blue-2"> ----

/**
 * One authored theme-value clause the parser could not use. The runtime warns
 * and drops; zero-runtime turns each one into a rule 3 violation.
 */
export type InlineValueIssue = { key: string; raw: string; message: string }
export type InlineValueIssueSink = (issue: InlineValueIssue) => void

type FlatBuckets = {
  values: Record<string, VariableValIn>
  themes: Record<string, Record<string, VariableValIn>> | null
}

type FlatThemeModifier = [
  name: string,
  kind: 0 | typeof modifierKindPlatform | typeof modifierKindTheme,
]
type FlatThemeClause = [payload: string, modifiers: FlatThemeModifier[]]
type FlatThemeValue = {
  base: string | null
  clauses: FlatThemeClause[] | null
  error: string | null
}
type FlatThemeScanContext = {
  source: string
  themeBuckets: Set<string>
  out: FlatThemeValue
  pending: FlatThemeModifier[] | null
  chainStart: number
  chainEnd: number
}

const themeUpdateFlatHandler: ClauseIdentityHandler<FlatThemeScanContext> = {
  segment(ctx, start, end, isBase) {
    if (isBase) {
      ctx.out.base = start < end ? ctx.source.slice(start, end) : null
    }
  },

  chain(ctx, start, end) {
    ctx.pending = []
    ctx.chainStart = start
    ctx.chainEnd = end
  },

  modifier(ctx, start, end) {
    const name = ctx.source.slice(start, end)
    const kind =
      // theme updates intentionally keep their subtree-specific collision order:
      // platform, then theme, then every unsupported kind. direct styles use
      // the shared vocabulary's state/media/platform/theme order instead.
      grammarPlatformNames.has(name)
        ? modifierKindPlatform
        : isRootThemeName(name) && ctx.themeBuckets.has(name)
          ? modifierKindTheme
          : 0
    ctx.pending!.push([name, kind])
  },

  clause(ctx, _start, _chainEnd, start, end) {
    ;(ctx.out.clauses ||= []).push([ctx.source.slice(start, end), ctx.pending!])
  },

  error(ctx, code: ClauseIdentityErrorCode, index) {
    if (ctx.out.error !== null) return
    if (code === 'empty-modifier') {
      ctx.out.error = 'a modifier chain has an empty segment'
    } else if (code === 'empty-payload') {
      ctx.out.error = `the "${ctx.source.slice(ctx.chainStart, ctx.chainEnd)}:" clause has no value`
    } else if (code === 'invalid-character') {
      ctx.out.error = `"${ctx.source[index]}" cannot appear in a value: it would end the declaration or rule`
    } else if (code === 'unterminated-string') {
      ctx.out.error = `unterminated ${ctx.source[index]} string`
    } else if (code === 'unterminated-comment') {
      ctx.out.error =
        'unterminated "/*" comment: it would swallow the rules after this one'
    } else if (code === 'stray-comment-close') {
      ctx.out.error = 'stray "*/": it would close a comment opened somewhere else'
    } else {
      ctx.out.error = 'unterminated "(" in value'
    }
  },
}

const parsedInlineValues = new WeakMap<ConfigRevisionState, Map<string, FlatThemeValue>>()

const addFlatValue = (
  out: FlatBuckets,
  key: string,
  raw: VariableValIn,
  conf: ThestralUIInternalConfig,
  onIssue?: InlineValueIssueSink
) => {
  // one authored value, one place that decides whether each clause is usable.
  // the runtime warns and says what it dropped; a build-time caller takes the
  // same diagnosis and makes it a hard error, where nothing is dropped because
  // nothing is built. so the disposition is the caller's and the diagnosis is
  // shared, and the two can never diverge on what is legal.
  const report = (once: string, message: string, dropped: string) => {
    const diagnosis = message.replace(/\.$/, '')
    if (onIssue) onIssue({ key, raw: String(raw), message: diagnosis })
    else warnOnce(once, `${diagnosis}. ${dropped}`)
  }
  if (typeof raw !== 'string') {
    out.values[key] = raw
    return
  }

  const generation = getConfigRevisionState(conf)
  let configValues = parsedInlineValues.get(generation)
  if (!configValues) {
    configValues = new Map()
    parsedInlineValues.set(generation, configValues)
  }

  let parsed = configValues.get(raw)
  if (!parsed) {
    parsed = { base: null, clauses: null, error: null }
    reduceFlatValueIdentity(raw, themeUpdateFlatHandler, {
      source: raw,
      themeBuckets: getThemeBucketNames(conf),
      out: parsed,
      pending: null,
      chainStart: 0,
      chainEnd: 0,
    })
    if (configValues.size >= 10_000) {
      configValues.clear()
    }
    configValues.set(raw, parsed)
  }

  if (parsed.error !== null) {
    report(
      `parse:${key}:${raw}`,
      `<ThemeUpdate ${key}="${raw}">: ${parsed.error}`,
      'Dropping.'
    )
    return
  }

  const { base, clauses } = parsed
  // The grammar hands back text, including numeric payloads. A bare token
  // reference retains lookup semantics outside a conditional expression.
  const payloadValue = (value: string) =>
    clauses && /^[-+]?(?:[0-9]+\.?[0-9]*|\.[0-9]+)$/.test(value) ? Number(value) : value
  if (base !== null) {
    out.values[key] = payloadValue(base)
  }

  if (!clauses) return
  for (const [payload, modifiers] of clauses) {
    let themeName: string | undefined
    let applies = true

    for (const [modifier, kind] of modifiers) {
      if (kind === modifierKindPlatform) {
        // platform is fixed for the process, so this resolves once per value
        applies &&= platformMatches(modifier)
        continue
      }
      if (kind === modifierKindTheme) {
        if (themeName !== undefined) {
          report(
            `two-themes:${key}:${raw}`,
            `<ThemeUpdate ${key}="${raw}">: "${themeName}:${modifier}:" targets two themes at once, which a subtree value can't express. Name the composed theme instead.`,
            'Dropping the clause.'
          )
          applies = false
          break
        }
        themeName = modifier
        continue
      }
      report(
        `unsupported-modifier:${modifier}`,
        `<ThemeUpdate ${key}="${raw}">: "${modifier}:" isn't supported here. Theme values apply to a whole subtree, so only theme (dark:) and platform (ios:) modifiers work.`,
        'Dropping the clause.'
      )
      applies = false
      break
    }

    if (!applies) continue
    if (themeName === undefined) {
      out.values[key] = payloadValue(payload)
    } else {
      ;((out.themes ||= {})[themeName] ||= {})[key] = payloadValue(payload)
    }
  }
}

// keyed by config and raw prop values, so repeat renders of the same <ThemeUpdate>
// reuse one layer object. downstream identity caches and snapshot bailouts key
// off this object. each config cache is bounded with the same clear-on-limit
// pattern as simpleHash's string cache.
const flatLayers = new WeakMap<ConfigRevisionState, Map<string, InlineValues>>()

/**
 * Reads theme-key props off a <ThemeUpdate> into the layer shape the rest of
 * the system already consumes. Returns null when the element carries no theme
 * key props at all, which is one loop over its props (two entries for a plain
 * `<ThemeUpdate>`) and no allocation.
 *
 * A key that is present but currently undefined still produces an empty
 * layer. Presence, not value, is what makes an element a theme-updating
 * one (the same rule `hasThemeUpdatingProps` applies to `name`), and it is
 * what keeps `<ThemeUpdate background={on ? 'red' : undefined}>` rendering the same
 * tree in both states instead of remounting its subtree when a value appears.
 */
export function getInlineValuesFromProps(
  props: Record<string, any>,
  conf: ThestralUIInternalConfig,
  onIssue?: InlineValueIssueSink
): InlineValues | null {
  let hasKey = false
  let cacheKey = ''
  for (const key in props) {
    if (reservedThemeProps[key]) continue
    hasKey = true
    const value = props[key]
    if (value == null) continue
    const serialized = serializeInlineValue(value)
    cacheKey += `${key.length}:${key}${serialized.length}:${serialized}`
  }

  if (!hasKey) return null

  const generation = getConfigRevisionState(conf)
  let configLayers = flatLayers.get(generation)
  if (!configLayers) {
    configLayers = new Map()
    flatLayers.set(generation, configLayers)
  }

  // a caller that asked for issues has to see them for every call, and a cache
  // hit reports nothing. the render path never passes a sink, so it keeps the
  // memo; the compiler calls this once per authored element.
  const cached = onIssue ? undefined : configLayers.get(cacheKey)
  if (cached) return cached

  const out: FlatBuckets = { values: {}, themes: null }
  for (const key in props) {
    if (reservedThemeProps[key]) continue
    const value = props[key]
    if (value == null) continue
    addFlatValue(out, key, value, conf, onIssue)
  }

  const layer: InlineValues = {
    values: out.values as InlineValues['values'],
    themes: (out.themes || undefined) as InlineValues['themes'],
  }
  if (!onIssue) {
    if (configLayers.size >= 10_000) {
      configLayers.clear()
    }
    configLayers.set(cacheKey, layer)
  }
  return layer
}
