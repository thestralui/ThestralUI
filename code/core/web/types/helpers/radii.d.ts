type ViewStyle = Partial<Record<(typeof radiusKeys)[number], number | string>> & {
    width?: unknown;
    height?: unknown;
};
export type Bounds = {
    width: number;
    height: number;
};
export declare function hasNativeRadiusDrawing(style: Record<string, unknown>): boolean;
export declare function needsNativeRadiusLayout(style: ViewStyle | null | undefined): boolean;
export declare function nativeCorners(style: ViewStyle, rtl: boolean): {
    borderTopLeftRadius: string | number;
    borderTopRightRadius: string | number;
    borderBottomLeftRadius: string | number;
    borderBottomRightRadius: string | number;
};
export declare function cornerExtents({ borderTopLeftRadius: tl, borderTopRightRadius: tr, borderBottomLeftRadius: bl, borderBottomRightRadius: br, }: ReturnType<typeof nativeCorners>): Bounds | undefined;
export declare function scaleToFit(extents: Bounds, width: number, height: number): number;
export declare function resolveNativeRadii<Style extends ViewStyle>(style: Style, bounds: Bounds | undefined, rtl: boolean): {
    frame: Style;
    needsBounds: boolean;
    needsRefit: (width: number, height: number) => boolean;
    corners: {
        borderTopLeftRadius: string | number;
        borderTopRightRadius: string | number;
        borderBottomLeftRadius: string | number;
        borderBottomRightRadius: string | number;
        borderRadius?: string | number | undefined;
    };
};
export declare const radiusKeys: readonly ["borderRadius", "borderTopLeftRadius", "borderTopRightRadius", "borderBottomLeftRadius", "borderBottomRightRadius", "borderTopStartRadius", "borderTopEndRadius", "borderBottomStartRadius", "borderBottomEndRadius", "borderStartStartRadius", "borderStartEndRadius", "borderEndStartRadius", "borderEndEndRadius"];
export {};
//# sourceMappingURL=radii.d.ts.map