import type { Edit } from '../../control.types';
import type { Selection, Status } from '../../forms/combobox/combobox.types';
import type { TreeNode } from './tree.model';
export type { Selection } from '../../forms/combobox/combobox.types';
export type { TreeNode } from './tree.model';
export type TreeProps = Edit & Selection & Status & {
    nodes: readonly TreeNode[];
    expanded?: string[];
    defaultExpanded?: string[];
    onExpandedChange?: (ids: string[]) => void;
    /** Retry a failed branch. The application owns child loading. */
    onRetry?: (id: string) => void;
};
