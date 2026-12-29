import type { Variable, VariableValIn } from '../style/config/schema'
import { isVariable } from '../style/config/tokens'
type InlineValues = {
  values?: Partial<Record<string, VariableValIn>>
  themes?: Partial<Record<string, Partial<Record<string, VariableValIn>>>>
}
// matches the theme-class scoping on web (Theme.tsx strips the scheme prefix
// before emitting t_ classes) and how theme nesting composes names: bucket
// "blue" applies under "dark_blue", "light_blue_surface1", or a top-level
// "blue" theme. scheme names never reach this (they resolve by scheme).
export const schemePrefix = /^(light|dark)_/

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

// sibling references that form a cycle compute to invalid CSS in the browser
// and are unresolvable in the native fixed-point resolver. contract:
// a key whose reference chain reaches a cycle in ANY
// effective map that can occur at runtime ({...values, ...matched theme
// buckets, ...scheme bucket}) is dropped from all emission, in every mode, so
// web and native stay identical regardless of the active theme. buckets can
// only co-occur when their names form a prefix chain (blue, blue_surface1),
// plus at most one scheme bucket, so those are exactly the maps checked.
export const cycleDroppedKeys = (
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

export function inlineValuesKey(inline: InlineValues): string {
  let key = serializeBucket(inline.values)
  if (inline.themes) {
    const themes = inline.themes as Record<string, InlineValues['values']>
    for (const name of Object.keys(themes).sort()) {
      key += `;${name}=${serializeBucket(themes[name])}`
    }
  }
  return key
}
export function inlineSchemes(
  inline: InlineValues,
  matched: string[] | undefined,
  activeScheme: string
) {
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
  return { effective, opposite }
}
export function inlineResolver(
  parentTheme: Record<string, Variable>,
  keySet: ReadonlySet<string>,
  dropped: ReadonlySet<string> | null,
  native: boolean,
  lookup: (name: string) => Variable | undefined
) {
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
      const token = lookup(name)
      if (token) return token.val
      return value
    }
    if (value && typeof value === 'object') {
      if (native && !('val' in value)) return value
      return value.val
    }
    return value
  }

  return resolveRaw
}
