import type { ReactNode } from 'react';
import type { Edit, Value } from '../../control.types.js';
import type { Status } from '../../forms/combobox/combobox.types.js';
import type { Page } from '../../navigation/pagination/pagination.types.js';
import type { ColumnSpec, Sort } from './data-table.model.js';
export type { Sort } from './data-table.model.js';
export type Column<T> = ColumnSpec<T> & {
    /** Display only. Text remains the sort and accessibility value. */
    renderCell?: (row: T) => ReactNode;
};
export type TableSource = {
    manual?: false;
    rowCount?: never;
} | {
    manual: true;
    rowCount: number;
};
export type TableSelection = {
    selection?: 'none';
} | ({
    selection: 'single';
} & Value<string | null>) | ({
    selection: 'multiple';
} & Value<string[]>);
export type DataTableProps<T> = Edit & Page & Status & TableSource & TableSelection & {
    rows: readonly T[];
    columns: readonly Column<T>[];
    getRowId: (row: T) => string;
    getRowLabel: (row: T) => string;
    isRowDisabled?: (row: T) => boolean;
    sort?: Sort | null;
    defaultSort?: Sort | null;
    onSortChange?: (next: Sort | null) => void;
    /** Defaults to 25 and is limited to 1 through 100. */
    pageSize?: number;
};
//# sourceMappingURL=data-table.types.d.ts.map