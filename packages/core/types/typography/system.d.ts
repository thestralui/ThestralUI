export type SystemFontScale = Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16, number>;
export declare const webSystemFontSizes: SystemFontScale;
export declare const nativeSystemFontSizes: SystemFontScale;
export declare const systemLineHeight: (size: number, isNative: boolean) => number;
export declare const v5LineHeight: (size: number, isNative: boolean) => number;
export declare function systemFontMetrics(sizes: Readonly<Record<string, number>>, overrides: Readonly<Record<string, unknown>>, sizeSize: (size: number) => number, sizeLineHeight: (size: number) => number): {
    size: Record<string, number>;
    lineHeight: Record<string, number>;
};
//# sourceMappingURL=system.d.ts.map