import type { Edit } from '../../control.types.js';
import type { Selection, Status } from '../../forms/combobox/combobox.types.js';
import type { TreeNode } from './tree.model.js';
export type { Selection } from '../../forms/combobox/combobox.types.js';
export type { TreeNode } from './tree.model.js';
export type TreeProps = Edit & Selection & Status & {
    nodes: readonly TreeNode[];
    expanded?: string[];
    defaultExpanded?: string[];
    onExpandedChange?: (ids: string[]) => void;
    /** Retry a failed branch. The application owns child loading. */
    onRetry?: (id: string) => void;
};
//# sourceMappingURL=tree.types.d.ts.map