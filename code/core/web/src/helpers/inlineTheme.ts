// A compiled island replays the class emitted by the compiler. Keep the
// layer resolver independent of the prop parser and CSS rule generator.
import { reservedThemeProps } from '@thestralui/helpers'
import { getAuthoredThemeScheme, copyAuthoredThemeScheme } from './themes'
import { createVariable, isVariable } from '../createVariable'
import { getConfigRevisionState, type ConfigRevisionState } from './grammarConfig'
import {
  themeUpdateStateKey,
  type ThemeUpdateLayerInfo,
  type ThemeUpdateState,
} from './themeUpdateState'
import { findVariableToken } from './variableValue'
import { warnOnce } from './warnOnce'
import type {
  ThestralUIInternalConfig,
  ThemeKeys,
  ThemeName,
  Variable,
  VariableValIn,
} from '../types'

const isProd = process.env.NODE_ENV === 'production'

export type InlineValues = {
  values?: { [Key in ThemeKeys]?: VariableValIn }
  themes?: {
    [Name in ThemeName]?: { [Key in ThemeKeys]?: VariableValIn }
  }
}

const themeKeySets = new WeakMap<ConfigRevisionState, Set<string>>()

export const getThemeKeySet = (conf: ThestralUIInternalConfig): Set<string> => {
  const generation = getConfigRevisionState(conf)
  const existing = themeKeySets.get(generation)
  if (existing) return existing
  const set = new Set<string>()
  for (const themeName in conf.themes) {
    for (const key in conf.themes[themeName]) {
      set.add(key)
    }
  }
  if (!isProd && process.env.NODE_ENV === 'development') {
    // <ThemeUpdate> reads every non-reserved prop as a theme key, so a theme key or
    // config variable sharing a name with one of Theme's own props could never
    // be set inline. Caught once per config, at the source.
    for (const key of set) {
      if (reservedThemeProps[key]) {
        console.error(
          `[thestralui] theme key "${key}" collides with a reserved theme prop, so it cannot be set with <ThemeUpdate ${key}="...">. Rename it.`
        )
      }
    }
  }
  themeKeySets.set(generation, set)
  return set
}

// matches the theme-class scoping on web (Theme.tsx strips the scheme prefix
// before emitting t_ classes) and how theme nesting composes names: bucket
// "blue" applies under "dark_blue", "light_blue_surface1", or a top-level
// "blue" theme. scheme names never reach this (they resolve by scheme).
const schemePrefix = /^(light|dark)_/

// non-scheme bucket names of a themes map, sorted so prefix chains apply
// least-specific first (blue before blue_surface1) — the same order the CSS
// rules are emitted in, where the later equal-specificity rule wins
export const getThemedBucketNames = (themes: InlineValues['themes']): string[] => {
  if (!themes) return []
  const names: string[] = []
  for (const name in themes) {
    if (name !== 'light' && name !== 'dark' && themes[name]) {
      names.push(name)
    }
  }
  return names.sort()
}

// the names a theme bucket can ever match: every '_'-joined prefix of every
// scheme-stripped theme name in the config. broader than the style grammar's
// theme modifiers, which require a top-level conf.themes key and so can't
// target a `blue` that only exists as `dark_blue`/`light_blue`
const themeBucketNameSets = new WeakMap<ConfigRevisionState, Set<string>>()

export const getThemeBucketNames = (conf: ThestralUIInternalConfig): Set<string> => {
  const generation = getConfigRevisionState(conf)
  let set = themeBucketNameSets.get(generation)
  if (!set) {
    set = new Set()
    for (const themeName in conf.themes) {
      const parts = themeName.replace(schemePrefix, '').split('_')
      for (let i = 1; i <= parts.length; i++) {
        set.add(parts.slice(0, i).join('_'))
      }
    }
    themeBucketNameSets.set(generation, set)
  }
  return set
}

export const warnOnUnknownThemeBucket = (
  name: string,
  conf: ThestralUIInternalConfig
) => {
  if (!getThemeBucketNames(conf).has(name)) {
    warnOnce(
      `unknown-theme:${name}`,
      `Theme inline value: modifier "${name}:" doesn't match any theme name in your config, so it will never apply.`
    )
  }
}

// sibling references that form a cycle compute to invalid CSS in the browser
// and are unresolvable in the native fixed-point resolver. contract:
// a key whose reference chain reaches a cycle in ANY
// effective map that can occur at runtime ({...values, ...matched theme
// buckets, ...scheme bucket}) is dropped from all emission, in every mode, so
// web and native stay identical regardless of the active theme. buckets can
// only co-occur when their names form a prefix chain (blue, blue_surface1),
// plus at most one scheme bucket, so those are exactly the maps checked.
export const getCycleDroppedKeys = (
  props: InlineValues,
  allowed?: Set<string>
): Set<string> | null => {
  const values = props.values as Record<string, VariableValIn> | undefined
  const themes = props.themes as
    | Record<string, Record<string, VariableValIn> | undefined>
    | undefined
  const light = themes?.light
  const dark = themes?.dark

  let dropped: Set<string> | null = null

  const check = (map: Record<string, VariableValIn>) => {
    for (const key in map) {
      if (allowed && !allowed.has(key)) continue
      const path: string[] = []
      const pathSet = new Set<string>()
      let current = key
      while (true) {
        if (pathSet.has(current)) {
          // everything from the cycle entry onward is unresolvable; the
          // earlier chain into it is too, so drop the whole walked path
          dropped ||= new Set()
          for (const k of path) dropped.add(k)
          break
        }
        path.push(current)
        pathSet.add(current)
        const value = map[current]
        if (typeof value !== 'string') break
        const next = value
        if (!(next in map) || (allowed && !allowed.has(next))) break
        current = next
      }
    }
  }

  const checkWithSchemes = (base: Record<string, VariableValIn>) => {
    check({ ...base, ...light })
    check({ ...base, ...dark })
  }

  checkWithSchemes(values || {})

  const bucketNames = getThemedBucketNames(props.themes)
  for (const name of bucketNames) {
    // full prefix chain present in the map, least-specific first (sorted
    // order guarantees prefixes come before their extensions)
    const merged: Record<string, VariableValIn> = { ...values }
    for (const other of bucketNames) {
      if (other === name || name.startsWith(`${other}_`)) {
        Object.assign(merged, themes![other])
      }
    }
    checkWithSchemes(merged)
  }

  if (dropped && !isProd && process.env.NODE_ENV === 'development') {
    const names = [...dropped]
    warnOnce(
      `cycle:${names.join(',')}`,
      `Theme inline values: reference cycle involving "${names.join('", "')}". These keys cannot resolve on either platform and are dropped.`
    )
  }

  return dropped
}

export const serializeInlineValue = (value: VariableValIn): string =>
  value && typeof value === 'object'
    ? `object:${JSON.stringify(value)}`
    : `${typeof value}:${String(value)}`

const serializeBucket = (bucket: InlineValues['values']): string => {
  if (!bucket) return ''
  const map = bucket as Record<string, VariableValIn>
  return Object.keys(map)
    .sort()
    .map((key) => {
      const value = serializeInlineValue(map[key])
      return `${key.length}:${key}${value.length}:${value}`
    })
    .join('')
}

// memoized per layer object: the flat-props path hands back identity-stable
// layers, so this is one serialization per distinct value set instead of one
// per render (getPropsKey calls it on every render of every <ThemeUpdate>)
const inlineKeys = new WeakMap<InlineValues, string>()

export const getInlineValuesKey = (inline: InlineValues): string => {
  const cached = inlineKeys.get(inline)
  if (cached !== undefined) return cached
  let key = serializeBucket(inline.values)
  if (inline.themes) {
    const themes = inline.themes as Record<string, InlineValues['values']>
    for (const name of Object.keys(themes).sort()) {
      key += `;${name}=${serializeBucket(themes[name])}`
    }
  }
  inlineKeys.set(inline, key)
  return key
}

const mergedThemeCache = new WeakMap<
  ConfigRevisionState,
  WeakMap<object, Map<string, Record<string, Variable>>>
>()

/**
 * Builds the merged theme for a `<ThemeUpdate>` layer: parent theme spread plus
 * overridden keys as variables, resolved per the shared contract (effective
 * map = values + matching non-scheme theme buckets + scheme bucket,
 * fixed-point references, cycle-involved keys dropped everywhere). Non-scheme
 * buckets match the subtree's resolved theme name by segment (bucket "blue"
 * under "dark_blue"), mirroring the theme-class scoping on web; dark/light
 * buckets resolve by the scheme derived from the theme name. Returns the
 * parent theme unchanged when nothing applies. Identity-stable per
 * (parentTheme, values, matched buckets, scheme) so snapshot bailouts and
 * proxy caches hold.
 */
export function getMergedInlineTheme(
  parentTheme: Record<string, Variable>,
  inline: InlineValues,
  themeName: string | undefined,
  conf: ThestralUIInternalConfig
): Record<string, Variable> {
  const generation = getConfigRevisionState(conf)
  const name = themeName || 'light'
  const activeScheme =
    getAuthoredThemeScheme(parentTheme) ??
    (name === 'dark' || name.startsWith('dark_') ? 'dark' : 'light')

  const bucketNames = getThemedBucketNames(inline.themes)
  let matched: string[] | undefined
  if (bucketNames.length) {
    const baseName = name
      .replace(/^([^_]+)_highContrast(?=_|$)/, '$1')
      .replace(schemePrefix, '')
    for (const bucketName of bucketNames) {
      if (!isProd && process.env.NODE_ENV === 'development') {
        warnOnUnknownThemeBucket(bucketName, conf)
      }
      if (baseName === bucketName || baseName.startsWith(`${bucketName}_`)) {
        matched ||= []
        matched.push(bucketName)
      }
    }
  }

  const cacheKey = `${getInlineValuesKey(inline)}|${activeScheme}|${matched ? matched.join(',') : ''}`

  // idempotency: re-applying the same layer to its own output is a no-op
  const existingInfo = (parentTheme as any)[themeUpdateStateKey] as
    | ThemeUpdateLayerInfo
    | undefined
  if (existingInfo?.generation === generation && existingInfo.key === cacheKey) {
    return parentTheme
  }

  let generationCache = mergedThemeCache.get(generation)
  let byKey = generationCache?.get(parentTheme)
  const cached = byKey?.get(cacheKey)
  if (cached) return cached

  const values = (inline.values || {}) as Record<string, VariableValIn>
  const themes = (inline.themes || {}) as Record<
    string,
    Record<string, VariableValIn> | undefined
  >
  const light = themes.light || {}
  const dark = themes.dark || {}
  const base = { ...values }
  if (matched) {
    for (const bucketName of matched) {
      Object.assign(base, themes[bucketName])
    }
  }
  const effective = { ...base, ...(activeScheme === 'dark' ? dark : light) }
  const opposite = { ...base, ...(activeScheme === 'dark' ? light : dark) }
  const keySet = getThemeKeySet(conf)
  const dropped = getCycleDroppedKeys(inline, keySet)

  // resolve one key within an effective map to a raw value (fixed-point over
  // sibling refs, then parent theme, then tokens); undefined = drop
  const resolveRaw = (keyIn: string, map: Record<string, VariableValIn>): unknown => {
    let value: VariableValIn | undefined = map[keyIn]
    while (typeof value === 'string') {
      const name: string = value
      if (keySet.has(name) && Object.hasOwn(map, name) && !dropped?.has(name)) {
        value = map[name]
        continue
      }
      const themeValue = parentTheme[name]
      if (themeValue !== undefined) {
        return isVariable(themeValue) ? themeValue.val : themeValue
      }
      const token = findVariableToken(conf.tokensParsed, name)
      if (token) return token.val
      return value
    }
    if (value && typeof value === 'object') {
      if (process.env.THESTRALUI_TARGET === 'native' && !('val' in value)) return value
      return value.val
    }
    return value
  }

  const info: ThemeUpdateLayerInfo = {
    key: cacheKey,
    generation,
    // nested layers: carry the parent layer's overrides forward (its values
    // are plain enumerable entries after the spread, but the iOS pair info
    // would otherwise be lost)
    overridden: new Set(existingInfo?.overridden),
    pairs: { ...existingInfo?.pairs },
  }

  const merged: Record<string, Variable> = copyAuthoredThemeScheme(
    { ...parentTheme },
    parentTheme
  )
  let didOverride = false

  // An opposite-only patch still invalidates any optimized color pair
  // inherited from the parent, even when the current value is unchanged.
  for (const key of Object.keys(opposite)) {
    if (
      keySet.has(key) &&
      !dropped?.has(key) &&
      opposite[key] != null &&
      effective[key] == null
    ) {
      didOverride = true
      info.overridden.add(key)
      delete info.pairs[key]
    }
  }

  for (const key of Object.keys(effective).sort()) {
    if (dropped?.has(key)) continue
    if (effective[key] == null) continue
    if (!keySet.has(key)) {
      warnOnce(
        `unknown:${key}`,
        `Theme inline value: "${key}" is not a theme key or config-declared variable (createThestralUI({ variables })) — dropping. Native can't resolve undeclared keys, so declaring it keeps platforms in sync.`
      )
      continue
    }
    const raw = resolveRaw(key, effective)
    if (raw === undefined) continue

    didOverride = true
    merged[key] = createVariable({ key, name: key, val: raw as any })
    info.overridden.add(key)
    delete info.pairs[key]

    // iOS fast-scheme pairs only when both scheme-effective values are
    // literals — references would need opposite-theme resolution, so those
    // keys deopt from DynamicColorIOS instead (tracked normally)
    const activeLiteral = effective[key]
    const oppositeLiteral = opposite[key]
    const isLiteral = (v: unknown) =>
      (typeof v === 'string' &&
        !(v in effective) &&
        !(v in opposite) &&
        !(v in parentTheme) &&
        !findVariableToken(conf.tokensParsed, v)) ||
      typeof v === 'number'
    if (isLiteral(activeLiteral) && isLiteral(oppositeLiteral)) {
      info.pairs[key] = {
        light: (activeScheme === 'light' ? activeLiteral : oppositeLiteral) as
          | string
          | number,
        dark: (activeScheme === 'dark' ? activeLiteral : oppositeLiteral) as
          | string
          | number,
      }
    }
  }

  // nothing applied: hand back the base unchanged (for a nested layer the
  // base is the outer merged theme, which is exactly right)
  if (!didOverride) {
    return parentTheme
  }

  Object.defineProperty(merged, themeUpdateStateKey, {
    value: info,
    enumerable: false,
  })

  byKey ||= new Map()
  if (!generationCache) {
    generationCache = new WeakMap()
    mergedThemeCache.set(generation, generationCache)
  }
  generationCache.set(parentTheme, byKey)
  if (byKey.size >= 10_000) {
    byKey.clear()
  }
  byKey.set(cacheKey, merged)
  return merged
}

const updateStates = new WeakMap<InlineValues, ThemeUpdateState>()

export function createThemeUpdateState(
  values: InlineValues,
  className?: string
): ThemeUpdateState {
  const cached = updateStates.get(values)
  if (cached && cached.className === className) return cached
  const state: ThemeUpdateState = {
    key: getInlineValuesKey(values),
    className,
    values,
    getTheme(parentTheme, themeName, config) {
      return getMergedInlineTheme(parentTheme, values, themeName, config) as any
    },
  }
  updateStates.set(values, state)
  return state
}
