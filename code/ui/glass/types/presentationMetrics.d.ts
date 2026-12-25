/** The smallest interactive side, independent of the painted control face. */
export declare const minimumControlSize: number;
export declare function compactOutlineInset(stroke: number): number;
export declare const compactMenuTitleInset: number;
export declare function nestedControlInset(density: number): number;
/** Minimum side for a nested hit target, in logical units at this display density. */
export declare function minimumNestedControlSize(density: number, host?: 'control' | 'list-cell'): number;
/** Use this inset for text padding and its negative margin. Android floors
 * native text padding but rounds the frame, which can move RTL text twice. */
export declare function getMaterialTextFocusInset(size: number, density: number): number;
export declare const presentationCorners: {
    readonly button: 8;
    readonly roundedRectangle: 12;
    readonly capsule: 9999;
    readonly dialog: 16;
    readonly material: 28;
};
//# sourceMappingURL=presentationMetrics.d.ts.map