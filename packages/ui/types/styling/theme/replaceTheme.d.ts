import type { ThemeDefinition } from '../public.js';
export declare function replaceTheme({ name, theme, }: {
    name: string;
    theme: Partial<Record<keyof ThemeDefinition, any>>;
}): {
    themeRaw: import("../public.js").ThemeParsed;
    theme: import("../public.js").ThemeParsed;
    cssRules: string[];
} | undefined;
//# sourceMappingURL=replaceTheme.d.ts.map