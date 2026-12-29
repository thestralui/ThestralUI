import type { CreateThemeOptions, CreateThemePalette, GenericTheme, ThemeMask } from './createThemeTypes.js';
export type ThemeInfo = {
    palette: CreateThemePalette;
    definition: ThemeMask;
    options?: CreateThemeOptions;
    cache: Map<any, any>;
};
export declare function getThemeInfo(theme: GenericTheme | ThemeMask): ThemeInfo | undefined;
export declare function setThemeInfo(theme: GenericTheme | ThemeMask, info: Omit<ThemeInfo, 'cache'>): void;
//# sourceMappingURL=themeInfo.d.ts.map