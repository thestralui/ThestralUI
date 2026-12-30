import type { Variable } from '@thestralui/core/style/config/schema';
import type { ContrastThemes } from '@thestralui/core/theme/inheritance';
type Theme = Record<string, Variable>;
export declare let shouldBuildThemeCSS: () => boolean;
export declare let themeRules: (props: {
    config: {
        highContrastThemes?: ContrastThemes;
        settings?: {
            addThemeClassName?: boolean | string;
        };
        themes?: Record<string, Record<string, unknown>>;
        variables?: Record<string, unknown>;
    };
    themeName: string;
    theme: Theme;
    names: string[];
    hasDarkLight?: boolean;
    useMutatedVariables?: boolean;
    sharedKeys?: Set<string>;
    defaultName?: string;
}, simpleHash: (name: string, size: number) => string, getAuthoredThemeScheme: (theme: Theme) => string | undefined, themeSchemeSelectorPrefix: string, variableToString: (value: unknown) => string, shouldAddPrefersColorThemes: boolean | undefined, selectionStyles?: (theme: Record<string, string>) => object | null | undefined) => string[];
export declare function bindThemeRules(host: {
    shouldBuildThemeCSS: typeof shouldBuildThemeCSS;
    themeRules: typeof themeRules;
}): void;
export {};
//# sourceMappingURL=themeRules.d.ts.map