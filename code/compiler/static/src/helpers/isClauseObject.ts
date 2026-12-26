function* clauseKeys(value: object) {
  for (const key in value) yield key
}

// Only the first enumerable key discriminates modifier chains from structured
// leaves such as shadowOffset. A default clause may occur anywhere.
export function isClauseObject(value: object, registry: { get(key: string): unknown }) {
  if ('default' in value) return true
  const [key] = clauseKeys(value)
  if (!key) return false
  let start = 0
  for (let index = 0; index <= key.length; index++) {
    if (index !== key.length && key.charCodeAt(index) !== 58) continue
    if (registry.get(key.slice(start, index)) === undefined) return false
    start = index + 1
  }
  return true
}
