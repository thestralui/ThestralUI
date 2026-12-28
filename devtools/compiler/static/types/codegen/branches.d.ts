import type { DynamicStyleEntry, PropEntry } from '../decisions/candidate.js';
type BranchDecisionNode = Extract<PropEntry['value'], {
    kind: 'conditional';
}>['tree'];
type Leaf = Extract<BranchDecisionNode, {
    kind: 'leaf';
}>;
export interface StyleSplit {
    style?: unknown;
    viewProps?: Record<string, unknown>;
    classNames?: Record<string, unknown>;
    rulesToInsert?: Record<string, unknown>;
}
export interface BranchResolver {
    collectLeaves(tree: BranchDecisionNode): Omit<Leaf, 'kind'>[];
    resolveBranch(entry: DynamicStyleEntry, value: unknown): {
        branchProps: Record<string, unknown>;
        branchSplit: StyleSplit | null;
    };
}
export declare function serializeBranch(source: string, node: BranchDecisionNode, serializeLeaf: (leaf: Leaf) => string): string;
export {};
//# sourceMappingURL=branches.d.ts.map