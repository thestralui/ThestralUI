export type PageIndicatorProps = {
    /** Show only dots, preserving the full scrub and accessibility target. */
    compact?: boolean;
    /** Shape of the selected mark on a compact Android track. Defaults to a dot. */
    androidActiveShape?: 'dot' | 'pill';
    count: number;
    page: number;
    onPageChange: (page: number) => void;
    accessibilityLabel: string;
    valueText?: string;
    direction?: 'ltr' | 'rtl';
    testID?: string;
};
export declare const pageCellWidth = 16;
export declare const pageMarkGap = 4;
export declare const pageDotSize = 6;
export declare function pillMarkers(visible: number, selected: number): (4 | 6 | 16)[];
export declare function pillSlot(marks: number[], x: number, width: number): number;
export declare function pageRange(count: number, page: number): {
    total: number;
    index: number;
    visible: number;
    start: number;
};
//# sourceMappingURL=pageIndicatorModel.d.ts.map