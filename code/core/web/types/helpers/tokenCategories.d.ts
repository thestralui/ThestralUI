export type StyleTokenCategory = 'size' | 'space' | 'radius' | 'zIndex' | 'fontSize';
export type RuntimeTokenCategory = StyleTokenCategory | 'color' | 'font' | 'fontFamily' | (string & {});
export declare function getTokenCategoryForProperty(property: string): RuntimeTokenCategory | undefined;
export declare function configuredTokenCategory(config: {
    tokensParsed: Readonly<Record<string, unknown>>;
}, property: string): RuntimeTokenCategory | undefined;
//# sourceMappingURL=tokenCategories.d.ts.map