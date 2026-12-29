import type { ThemeDefinition, ThemeName } from '../public.js';
export declare function updateTheme({ name, theme, }: {
    name: ThemeName | (string & {});
    theme: Partial<Record<keyof ThemeDefinition, any>>;
}): {
    themeRaw: import("../public.js").ThemeParsed;
    theme: import("../public.js").ThemeParsed;
    cssRules: string[];
} | undefined;
//# sourceMappingURL=updateTheme.d.ts.map