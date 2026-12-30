export declare function collapseNativeShorthands(style: unknown): unknown;
/**
 * native host styles contain only completed pixel metrics. this compact record
 * retains the authored text metric long enough for a DOM primitive or runtime
 * Text descendant to apply it against its effective font size.
 */
export type NativeTextMetrics = {
    fontSize?: number;
    lineHeight?: number | `${number}px` | 'normal';
};
export declare function nativeTextMetrics(result: unknown): NativeTextMetrics | null;
export declare function mergeNativeTextMetrics(current: NativeTextMetrics | null, next: NativeTextMetrics | null): NativeTextMetrics | null;
export declare const measuredCornerReason = "Native rounded clips and non-solid borders require host layout";
export declare function createCornerCheck(needsCustomFit: boolean): (style: Record<string, unknown>) => boolean;
//# sourceMappingURL=styles.d.ts.map