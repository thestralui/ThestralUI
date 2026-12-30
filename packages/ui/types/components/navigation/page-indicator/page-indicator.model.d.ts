export declare const pageCellWidth = 16;
export declare const pageMarkGap = 4;
export declare const pageDotSize = 6;
export declare function pillMarkers(visible: number, selected: number): (4 | 6 | 16)[];
export declare function pillSlot(marks: number[], x: number, width: number): number;
export declare function pageRange(count: number, page: number, limit?: number): {
    total: number;
    index: number;
    visible: number;
    start: number;
};
//# sourceMappingURL=page-indicator.model.d.ts.map