type FontValues = Readonly<Record<string, unknown>>;
type FontSections = {
    size: FontValues;
    lineHeight?: FontValues;
    weight?: FontValues;
    letterSpacing?: FontValues;
    transform?: FontValues;
    style?: FontValues;
    color?: FontValues;
};
export declare function fontStyleForSize(sizeTokenIn: number | string | true, font: FontSections | undefined, fontFamily: unknown): {
    fontSize: string | number | true;
    color?: undefined;
    fontFamily?: undefined;
    fontStyle?: undefined;
    fontWeight?: undefined;
    letterSpacing?: undefined;
    lineHeight?: undefined;
    textTransform?: undefined;
} | {
    fontSize: number;
    fontFamily: unknown;
    color?: undefined;
    fontStyle?: undefined;
    fontWeight?: undefined;
    letterSpacing?: undefined;
    lineHeight?: undefined;
    textTransform?: undefined;
} | {
    color: unknown;
    fontFamily: unknown;
    fontSize: unknown;
    fontStyle: unknown;
    fontWeight: unknown;
    letterSpacing: unknown;
    lineHeight: unknown;
    textTransform: unknown;
};
export {};
//# sourceMappingURL=fontStyle.d.ts.map