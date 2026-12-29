import type { Variable } from '@thestralui/core/style/config/schema';
import { type ContrastThemes } from '@thestralui/core/theme/inheritance';
type ThemeParsed = Record<string, Variable>;
type CreateThestralUIProps = {
    highContrastThemes?: ContrastThemes;
    settings?: {
        addThemeClassName?: boolean | string;
    };
    themes?: Record<string, Record<string, unknown>>;
    variables?: Record<string, unknown>;
};
export declare const shouldBuildThemeCSS: () => boolean;
type ThemeCSSProps = {
    config: CreateThestralUIProps;
    themeName: string;
    theme: ThemeParsed;
    names: string[];
    hasDarkLight?: boolean;
    useMutatedVariables?: boolean;
    sharedKeys?: Set<string>;
    defaultName?: string;
};
export declare function themeRules(props: ThemeCSSProps, simpleHash: (name: string, size: number) => string, getAuthoredThemeScheme: (theme: ThemeParsed) => string | undefined, themeSchemeSelectorPrefix: string, variableToString: (value: unknown) => string, shouldAddPrefersColorThemes: boolean | undefined, selectionStyles?: (theme: Record<string, string>) => object | null | undefined): string[];
export {};
//# sourceMappingURL=theme-rules.d.ts.map