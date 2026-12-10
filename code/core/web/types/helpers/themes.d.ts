import type { CreateThestralUIProps, ThemeParsed } from '../types.js';
export declare const highContrastName: (name: string) => string;
type ContrastThemes = NonNullable<CreateThestralUIProps['highContrastThemes']>;
export declare function getHighContrastValues(name: string, overrides: ContrastThemes): Record<string, string>;
export declare function addHighContrastThemes(themes: Record<string, ThemeParsed>, overrides: ContrastThemes): void;
export declare function getAuthoredThemeScheme(theme: any): 'light' | 'dark' | undefined;
export declare function setAuthoredThemeScheme<T>(target: T, scheme: 'light' | 'dark'): T;
export declare function copyAuthoredThemeScheme<T>(target: T, source: any): T;
export declare const themeSchemeSelectorPrefix = ".tm_scheme_";
export declare function ensureThemeVariable(theme: any, key: string): void;
export {};
//# sourceMappingURL=themes.d.ts.map