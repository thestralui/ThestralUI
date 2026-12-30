import type { DynamicStyleEntry, PropEntry } from '../decisions/candidate'

type BranchDecisionNode = Extract<PropEntry['value'], { kind: 'conditional' }>['tree']
type Leaf = Extract<BranchDecisionNode, { kind: 'leaf' }>

export interface StyleSplit {
  style?: unknown
  viewProps?: Record<string, unknown>
  classNames?: Record<string, unknown>
  rulesToInsert?: Record<string, unknown>
}

export interface BranchResolver {
  collectLeaves(tree: BranchDecisionNode): Omit<Leaf, 'kind'>[]
  resolveBranch(
    entry: DynamicStyleEntry,
    value: unknown
  ): {
    branchProps: Record<string, unknown>
    branchSplit: StyleSplit | null
  }
}

export function serializeBranch(
  source: string,
  node: BranchDecisionNode,
  serializeLeaf: (leaf: Leaf) => string
): string {
  if (node.kind === 'leaf') return serializeLeaf(node)
  const test = source.slice(node.test.start, node.test.end)
  const whenTrue = serializeBranch(source, node.whenTrue, serializeLeaf)
  const whenFalse = serializeBranch(source, node.whenFalse, serializeLeaf)
  return `(${test}) ? ${whenTrue} : ${whenFalse}`
}
