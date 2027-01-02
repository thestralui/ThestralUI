export type Sort = {
    column: string;
    direction: 'ascending' | 'descending';
};
export type ColumnSpec<T> = {
    id: string;
    header: string;
    text: (row: T) => string;
    compare?: (a: T, b: T) => number;
    sortable?: boolean;
    width?: number;
    pin?: 'start' | 'end';
    align?: 'start' | 'center' | 'end';
};
export type TableRow<T> = {
    id: string;
    data: T;
    disabled: boolean;
};
export declare const selectorWidth = 52;
export declare function uniqueRows<T>(data: readonly T[], getId: (row: T) => string, disabled?: (row: T) => boolean, strict?: boolean): {
    rows: TableRow<T>[];
    ids: Set<string>;
};
export declare function columnLayout<C extends {
    id: string;
    width?: number;
    pin?: 'start' | 'end';
}>(columns: readonly C[], selection: boolean, strict?: boolean): {
    start: C[];
    center: C[];
    end: C[];
    columns: C[];
    width: (c: C) => number;
    offsets: Map<string, number>;
    leading: number;
    trailing: number;
};
export declare function canSort<T>(column: ColumnSpec<T>): boolean;
export declare function sortedRows<T>(rows: TableRow<T>[], columns: readonly ColumnSpec<T>[], sort: Sort | null, locale?: string): TableRow<T>[];
export type TableValue = string | string[] | null;
export declare function cleanSelection(value: TableValue, ids?: ReadonlySet<string>): TableValue;
export declare function togglePage(selected: string[], page: string[]): string[];
//# sourceMappingURL=data-table.model.d.ts.map