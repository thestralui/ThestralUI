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
/** The smallest interactive side, independent of the painted control face. */
export declare function minimumControlSide(isAndroid: boolean): 44 | 48;
export declare function compactOutlineInset(stroke: number): number;
export declare const compactMenuTitleInset: number;
export declare function nestedInset(isAndroid: boolean, density: number): number;
/** Minimum side for a nested hit target, in logical units at this display density. */
export declare function minimumNestedSide(isAndroid: boolean, density: number, host?: 'control' | 'list-cell'): number;
/** Use this inset for text padding and its negative margin. Android floors
 * native text padding but rounds the frame, which can move RTL text twice. */
export declare function materialTextInset(isAndroid: boolean, size: number, density: number): number;
export {};
//# sourceMappingURL=hit-area.d.ts.map