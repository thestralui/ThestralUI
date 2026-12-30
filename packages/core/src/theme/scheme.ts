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
