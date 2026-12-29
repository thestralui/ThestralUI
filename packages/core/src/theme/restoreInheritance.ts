export function restoreInheritance(
  rules: string[],
  original: object | undefined,
  theme: object,
  prefix: string,
  simpleHash: (key: string, min: number) => string
): string[] {
  // Omission alone would expose the old declaration at equal specificity.
  // Restore CSS inheritance for removed keys in both explicit and automatic
  // color-scheme selectors, leaving any contrast or selection rules intact.
  let resets = ''
  for (const key of Object.keys(original ?? {})) {
    if (!(key in theme)) {
      resets += `--${prefix}${simpleHash(key, 40)}:inherit;`
    }
  }
  if (!resets) return rules
  const result = rules.slice()
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i]
    if (i !== 0 && !rule.startsWith('@media(prefers-color-scheme:')) continue
    const start = rule.lastIndexOf('{') + 1
    result[i] = rule.slice(0, start) + resets + rule.slice(start)
  }
  return result
}
