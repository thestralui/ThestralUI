export type TreeNode = {
  id: string
  label: string
  disabled?: boolean
  children?: readonly TreeNode[]
  loading?: boolean
  error?: string
}

export type TreeRow = TreeNode & {
  depth: number
  position: number
  size: number
  parent?: string
  expanded?: boolean
}

/** The stack contains open levels only. An expanded chain may be much
 * deeper than the JS call stack, and bad data can link back to an ancestor. */
export function flattenTree(nodes: readonly TreeNode[], expanded: ReadonlySet<string>) {
  type Level = {
    nodes: readonly TreeNode[]
    cursor: number
    siblings: TreeRow[]
    parent?: string
  }
  const stack: Level[] = [{ nodes, cursor: 0, siblings: [] }]
  const rows: TreeRow[] = []
  const indices = new Map<string, number>()
  while (stack.length) {
    const level = stack[stack.length - 1]
    if (level.cursor >= level.nodes.length) {
      for (const row of level.siblings) row.size = level.siblings.length
      stack.pop()
      continue
    }
    const node = level.nodes[level.cursor++]
    if (!node.id || indices.has(node.id)) continue
    const branch = !!(node.children?.length || node.loading || node.error)
    const row: TreeRow = {
      ...node,
      depth: stack.length,
      position: level.siblings.length + 1,
      size: 0,
      parent: level.parent,
      expanded: branch ? expanded.has(node.id) : undefined,
    }
    indices.set(node.id, rows.length)
    rows.push(row)
    level.siblings.push(row)
    if (row.expanded && !node.error && !node.loading && node.children?.length)
      stack.push({ nodes: node.children, cursor: 0, siblings: [], parent: node.id })
  }
  return { rows, indices }
}

export function treeMatch(
  rows: readonly TreeRow[],
  index: number,
  text: string,
  locale?: string
) {
  let collator: Intl.Collator | undefined
  try {
    collator = new Intl.Collator(locale, { usage: 'search', sensitivity: 'base' })
  } catch {
    /* Fall back to case folding. */
  }
  for (let i = 1; i <= rows.length; i++) {
    const position = (index + i) % rows.length
    const item = rows[position]
    if (item.disabled) continue
    const prefix = item.label.slice(0, text.length)
    if (
      collator
        ? !collator.compare(prefix, text)
        : prefix.toLowerCase() === text.toLowerCase()
    )
      return position
  }
  return -1
}
