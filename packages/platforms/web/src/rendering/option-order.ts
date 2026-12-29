type TreeNode = ReturnType<React.ComponentRef<'div'>['getRootNode']>

export function hasOrder(node: unknown): node is TreeNode {
  return typeof (node as TreeNode | null)?.compareDocumentPosition === 'function'
}

export function compareOrder(aNode: unknown, bNode: unknown) {
  if (!bNode || !hasOrder(aNode)) return 0
  const position = aNode.compareDocumentPosition(bNode as TreeNode)
  if (position & 1) return 0 // Disconnected nodes have no shared document order.
  if (position & 4) return -1
  if (position & 2) return 1
  return 0
}
