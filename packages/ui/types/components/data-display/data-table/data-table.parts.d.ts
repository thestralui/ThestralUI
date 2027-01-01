import { useValueField } from '../../forms/field/use-value-field.js';
import { type TableRow, type TableValue } from './data-table.model.js';
import type { Column, DataTableProps } from './data-table.types.js';
type Target = {
    focus(): void;
};
type Binding = ReturnType<typeof useValueField<TableValue, Target>>;
export type Table<T> = ReturnType<typeof useTable<T>>;
export type Selector = {
    id?: string;
    label: string;
    testID?: string;
    checked: boolean | 'mixed';
    disabled: boolean;
    onPress: () => void;
    target?: (node: Target | null) => void;
};
export declare function DataTable<T>(props: DataTableProps<T>): import("react").JSX.Element;
declare function useTable<T>(props: DataTableProps<T>, rows: TableRow<T>[], field?: Binding): {
    props: DataTableProps<T>;
    layout: {
        start: Column<T>[];
        center: Column<T>[];
        end: Column<T>[];
        columns: Column<T>[];
        width: (c: Column<T>) => number;
        offsets: Map<string, number>;
        leading: number;
        trailing: number;
    };
    visible: TableRow<T>[];
    heading: (column: Column<T>) => {
        order: "ascending" | "descending" | undefined;
        symbol: "down" | "up" | undefined;
        state: string;
        label: string;
        onPress(): void;
    };
    selector: (row?: TableRow<T>) => Selector | undefined;
    disabled: boolean;
    system: boolean;
    direction: "ltr" | "rtl";
    label: string;
    text: {
        token: {
            family: string;
            size: number;
            weight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            lineHeight: number;
            letterSpacing: number;
            textStyle: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
            materialRole: string;
            maxFontSizeMultiplier: number;
        } | {
            family: string;
            size: number;
            weight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            lineHeight: number;
            letterSpacing: number;
            textStyle: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
            materialRole: string;
            maxFontSizeMultiplier: number;
            baseWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        };
        style: {
            overflow?: "visible" | undefined;
            padding?: number | undefined;
            margin?: number | undefined;
            fontFamily: string | undefined;
            fontSize: number;
            fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            lineHeight: number;
            letterSpacing: number;
        };
        text: {
            allowFontScaling: boolean;
            dynamicTypeRamp: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
            maxFontSizeMultiplier: number;
            style: {
                overflow?: "visible" | undefined;
                padding?: number | undefined;
                margin?: number | undefined;
                fontFamily: string | undefined;
                fontSize: number;
                fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
                letterSpacing: number;
                lineHeight: number;
            };
        };
    };
    index: number;
    total: number;
    range: string;
    message: string | undefined;
    requestPage: import("../../../hooks/use-controllable-state/index.js").ControllableStateSetter<number, import("../../../styling/eventDetails.js").ThestralUIChangeEventDetails>;
    pending: boolean;
    testID: string | undefined;
    selection: "multiple" | "none" | "single" | undefined;
    selecting: boolean;
};
export {};
//# sourceMappingURL=data-table.parts.d.ts.map