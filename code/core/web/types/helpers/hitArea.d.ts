type Insets = Partial<Record<'left' | 'right' | 'top' | 'bottom', number>>;
type HitSlop = number | Insets | null | undefined;
export declare function insetFor(nativeTargetSize: number, dimension: unknown, density?: number): number;
export declare function mergeHitSlop(first: HitSlop, second: HitSlop): {
    left: number;
    right: number;
    top: number;
    bottom: number;
};
export declare function adjustedHitSlop(x: number, y: number, adjacent: 'row' | 'column' | undefined, gap: number, requested: HitSlop): {
    left: number;
    right: number;
    top: number;
    bottom: number;
};
export declare function controlMetrics(isAndroid: boolean): {
    minimumControlSize: number;
    compactOutlineInset: (stroke: number) => number;
    compactMenuTitleInset: number;
    nestedControlInset: (density: number) => number;
    minimumNestedControlSize: (density: number, host?: 'control' | 'list-cell') => number;
    getMaterialTextFocusInset: (size: number, density: number) => number;
};
export {};
//# sourceMappingURL=hitArea.d.ts.map