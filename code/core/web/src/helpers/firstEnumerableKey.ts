// Theme maps and transform objects can have inherited enumerable entries.
// Read one key without evaluating getters on the remaining entries.
function* enumerableKeys(value: object) {
  for (const key in value) yield key
}

export function firstEnumerableKey(value: object): string | undefined {
  const [first] = enumerableKeys(value)
  return first
}
