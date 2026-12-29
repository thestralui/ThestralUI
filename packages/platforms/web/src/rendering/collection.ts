// Sort the mounted refs directly. Some hosts consume the data attribute.
export function orderItems<Item extends { ref: { current: unknown } }>(
  container: unknown,
  items: Item[]
): Item[] {
  if (!container) return []
  const root = container as ParentNode
  return items
    .filter((item) => {
      const node = item.ref.current as ParentNode | undefined
      return node && root.contains(node)
    })
    .sort((left, right) => {
      const a = left.ref.current as ParentNode
      const b = right.ref.current as ParentNode
      if (a === b) return 0
      return a.compareDocumentPosition(b) & a.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    })
}
