import type { Named } from '../../control.types.js';
export type Page = {
    /** Zero-based page index. */
    page?: number;
    defaultPage?: number;
    onPageChange?: (page: number) => void;
};
export type PaginationProps = Named & Page & {
    pageCount: number;
    /** Size of the sliding window, excluding endpoints. Defaults to five. */
    visiblePages?: 3 | 5 | 7;
    /** Enable normal browser navigation, including modified clicks. */
    getHref?: (page: number) => string;
    disabled?: boolean;
};
//# sourceMappingURL=pagination.types.d.ts.map