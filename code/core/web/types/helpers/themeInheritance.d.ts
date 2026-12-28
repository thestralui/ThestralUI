export declare const highContrastName: (name: string) => string;
export type ContrastThemes = Record<string, Record<string, string>>;
export declare function getHighContrastValues(name: string, overrides: ContrastThemes): Record<string, string>;
export declare function resolveThemeName(parentName: string, name: string | undefined, themes: Record<string, any>, forceUpdate: boolean, native: boolean, getScheme: (name: string) => string | undefined, getAuthoredThemeScheme: (theme: unknown) => 'dark' | 'light' | undefined): string | null;
//# sourceMappingURL=themeInheritance.d.ts.map