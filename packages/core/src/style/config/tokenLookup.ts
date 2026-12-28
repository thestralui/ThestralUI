// Resolve a configured token by name or variable key, keeping unknown inputs as-is.
export function lookupToken<T>(
  tokens: Readonly<Record<string, T>>,
  input: string | object
): T | string | object {
  const key = typeof input === 'object' ? (input as { key: string }).key : String(input)
  return tokens[key] ?? input
}
