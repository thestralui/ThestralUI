export type StandardTokenCategory = "space" | "size" | "radius" | "zIndex" | "color" | "fontFamily" | "fontSize" | "fontWeight" | "lineHeight" | "letterSpacing";
export type TokenCategory = StandardTokenCategory | (string & {});
export declare function getTokenCategory(prop: string): TokenCategory | null;
export declare const borderSideSuffix: Readonly<Record<string, readonly string[]>>;
export declare const radiusCornerProps: Readonly<Record<string, readonly string[]>>;
export declare const sizeUtilityProps: readonly string[];
export declare const insetAxisProps: Readonly<Record<string, readonly string[]>>;
export declare const percentUtilityProps: ReadonlySet<string>;

//# sourceMappingURL=utilityProps.d.ts.map