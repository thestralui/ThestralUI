export type TreeNode = {
    id: string;
    label: string;
    disabled?: boolean;
    children?: readonly TreeNode[];
    loading?: boolean;
    error?: string;
};
export type TreeRow = TreeNode & {
    depth: number;
    position: number;
    size: number;
    parent?: string;
    expanded?: boolean;
};
/** The stack contains open levels only. An expanded chain may be much
 * deeper than the JS call stack, and bad data can link back to an ancestor. */
export declare function flattenTree(nodes: readonly TreeNode[], expanded: ReadonlySet<string>): {
    rows: TreeRow[];
    indices: Map<string, number>;
};
export declare function treeMatch(rows: readonly TreeRow[], index: number, text: string, locale?: string): number;
//# sourceMappingURL=tree.model.d.ts.map