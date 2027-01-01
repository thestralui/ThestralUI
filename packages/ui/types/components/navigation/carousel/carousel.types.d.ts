import type { ReactNode } from 'react';
import type { Named } from '../../control.types.js';
export type CarouselProps<T> = Named & {
    items: readonly T[];
    getKey: (item: T) => string;
    renderItem: (item: T, index: number) => ReactNode;
    getLabel: (item: T, index: number) => string;
    /** Zero-based index. Omit to track a selected key across reordering. */
    page?: number;
    defaultPage?: number;
    onPageChange?: (page: number) => void;
    showIndicator?: boolean;
    disabled?: boolean;
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
//# sourceMappingURL=carousel.types.d.ts.map