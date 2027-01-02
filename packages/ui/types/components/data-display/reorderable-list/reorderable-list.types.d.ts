import type { ReactNode } from 'react';
import type { Edit, Value } from '../../control.types.js';
export type ReorderableListProps<T> = Edit & Value<readonly string[]> & {
    items: readonly T[];
    getKey: (item: T) => string;
    getLabel: (item: T) => string;
    renderItem: (item: T, index: number) => ReactNode;
    onMove?: (id: string, from: number, to: number) => void;
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
//# sourceMappingURL=reorderable-list.types.d.ts.map