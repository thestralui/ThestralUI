// Numeric values bypass token lookup in the caller. A missing half-step
// falls back to its whole step before applying the requested offset.
export function resolveFontSizeKey(
  input: string | true | null | undefined,
  fontSize: object | undefined,
  fallback: object,
  relativeSize: number
): { token: string; missing?: { size: string; keys: string[] } } {
  const size =
    input == null || input === true
      ? 'sm' in (fontSize ?? {})
        ? 'sm'
        : '4'
      : String(input).replace(/^\$/, '')
  const keys = Object.keys(fontSize ?? fallback)
  let index = keys.indexOf(size)
  if (index === -1 && size.endsWith('.5')) index = keys.indexOf(size.replace('.5', ''))
  const offset = Math.min(Math.max(0, index + relativeSize), keys.length - 1)
  return {
    token: keys[offset] ?? size,
    missing: index === -1 ? { size, keys } : undefined,
  }
}
