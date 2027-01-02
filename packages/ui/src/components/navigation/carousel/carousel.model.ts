export function pages<T>(items: readonly T[], getKey: (item: T) => string) {
  const keys = new Set<string>()
  const result: { item: T; key: string }[] = []
  for (const item of items) {
    const key = getKey(item)
    if (keys.has(key)) continue
    keys.add(key)
    result.push({ item, key })
  }
  return result
}

export function mountedPages(index: number, count: number, focused: number) {
  const indices = [index - 1, index, index + 1].filter((i) => i >= 0 && i < count)
  if (focused >= 0 && !indices.includes(focused)) {
    if (focused < index) indices.unshift(focused)
    else indices.push(focused)
  }
  return indices
}
