import type { CreateThestralUIProps, ThemeParsed } from '../types'
import { createVariable, isVariable } from '../createVariable'

export const highContrastName = (name: string) =>
  name.replace(/^[^_]+/, (root) => root + '_highContrast')

type ContrastThemes = NonNullable<CreateThestralUIProps['highContrastThemes']>

export function getHighContrastValues(name: string, overrides: ContrastThemes) {
  const parts = name.split('_')
  const values: Record<string, string> = Object.assign(
    {},
    ...parts.map((_, i) => overrides[parts.slice(0, i + 1).join('_')])
  )
  const resolved: Record<string, string> = {}
  for (const key of Object.keys(values)) {
    let target = values[key]
    const seen = new Set([key])
    while (Object.hasOwn(values, target) && !seen.has(target)) {
      seen.add(target)
      target = values[target]
    }
    resolved[key] = target
  }
  return resolved
}

export function addHighContrastThemes(
  themes: Record<string, ThemeParsed>,
  overrides: ContrastThemes
) {
  for (const name of Object.keys(themes)) {
    const variant = highContrastName(name)
    if (variant in themes) continue
    // Theme packs can contain hundreds of palettes. Resolve only the variants a screen uses.
    let resolved: ThemeParsed | undefined
    Object.defineProperty(themes, variant, {
      get() {
        if (resolved) return resolved
        const base = themes[name]
        const values = getHighContrastValues(name, overrides)
        if (!Object.keys(values).length) return (resolved = base)
        const next = copyAuthoredThemeScheme({ ...base }, base)
        for (const [key, target] of Object.entries(values)) {
          next[key] = createVariable({ key, name: key, val: base[target]?.val ?? target })
        }
        return (resolved = next)
      },
    })
  }
}

const schemeKey = /* @__PURE__ */ Symbol.for('thestralui.theme.scheme')

export function getAuthoredThemeScheme(theme: any): 'light' | 'dark' | undefined {
  const scheme = theme[schemeKey]
  return scheme === 'light' || scheme === 'dark' ? scheme : undefined
}

export function setAuthoredThemeScheme<T>(target: T, scheme: 'light' | 'dark'): T {
  Object.defineProperty(target, schemeKey, { value: scheme })
  return target
}

export function copyAuthoredThemeScheme<T>(target: T, source: any): T {
  const scheme = getAuthoredThemeScheme(source)
  if (scheme) setAuthoredThemeScheme(target, scheme)
  return target
}

// a client that rebuilds its themes from the generated css has no theme
// objects to read the authored scheme from, so each authored theme's rule
// carries it as a selector that never matches an element.
export const themeSchemeSelectorPrefix = '.tm_scheme_'

// mutates, freeze after
// shared by createThestralUI so extracted here
export function ensureThemeVariable(theme: any, key: string) {
  const val = theme[key]
  const variable = isVariable(val)
  if (!variable || val.name !== key) {
    theme[key] = createVariable({
      key: variable ? val.name : key,
      name: key,
      val: variable ? val.val : val,
    })
  }
}
