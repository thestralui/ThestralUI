export const highContrastName = (name: string) =>
  name.replace(/^[^_]+/, (root) => root + '_highContrast')

export type ContrastThemes = Record<string, Record<string, string>>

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

export function resolveThemeName(
  parentName: string,
  name: string | undefined,
  themes: Record<string, any>,
  forceUpdate: boolean,
  native: boolean,
  getScheme: (name: string) => string | undefined,
  getAuthoredThemeScheme: (theme: unknown) => 'dark' | 'light' | undefined
): string | null {
  if (!name) return null
  let found: string | null = null
  if (!getScheme(name)) {
    let base = parentName
    let scheme: 'light' | 'dark' | undefined
    while (base) {
      if (themes[base]) scheme ??= getAuthoredThemeScheme(themes[base])
      const candidate = `${base}_${name}`
      if (candidate in themes) {
        found = candidate
        break
      }
      base = base.substring(0, base.lastIndexOf('_'))
    }
    if (!found && scheme && scheme + '_' + name in themes) found = scheme + '_' + name
  }
  if (!found && name in themes) {
    const variant =
      native && parentName.split('_')[1] === 'highContrast' && highContrastName(name)
    found = variant && variant in themes ? variant : name
  }

  if (!forceUpdate && found === parentName && found !== 'light' && found !== 'dark') {
    return null
  }

  return found
}
