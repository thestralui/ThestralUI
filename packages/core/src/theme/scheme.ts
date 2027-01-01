const schemeKey = /* @__PURE__ */ Symbol.for('thestralui.theme.scheme')

/** Copy a palette with an explicit color scheme, preserving its token types. */
export function withThemeScheme<T extends object>(theme: T, scheme: 'light' | 'dark'): T {
  return { ...theme, [schemeKey]: scheme }
}

export function getAuthoredThemeScheme(theme: any): 'light' | 'dark' | undefined {
  const scheme = theme[schemeKey]
  return scheme === 'light' || scheme === 'dark' ? scheme : undefined
}

export function setAuthoredThemeScheme<T>(target: T, scheme: 'light' | 'dark'): T {
  // Parsed variables keep the marker private even if the source was spread.
  Object.defineProperty(target, schemeKey, { value: scheme, enumerable: false })
  return target
}

export function copyAuthoredThemeScheme<T>(target: T, source: any): T {
  const scheme = getAuthoredThemeScheme(source)
  if (scheme) setAuthoredThemeScheme(target, scheme)
  return target
}
