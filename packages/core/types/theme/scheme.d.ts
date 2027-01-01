/** Copy a palette with an explicit color scheme, preserving its token types. */
export declare function withThemeScheme<T extends object>(theme: T, scheme: 'light' | 'dark'): T;
export declare function getAuthoredThemeScheme(theme: any): 'light' | 'dark' | undefined;
export declare function setAuthoredThemeScheme<T>(target: T, scheme: 'light' | 'dark'): T;
export declare function copyAuthoredThemeScheme<T>(target: T, source: any): T;
//# sourceMappingURL=scheme.d.ts.map