export type ThemeConfig = {
    cssRuleSets: string[];
    getThemeRulesSets: () => string[];
};
/**
 * Generates CSS for fonts
 */
export declare function createFontCSS(fontsParsed: Record<string, any> | undefined, registerFontVariables: (fontParsed: any) => string[]): Record<string, {
    name: string;
    declarations: string[];
    language?: string;
    fontParsed: any;
}>;
/**
 * Builds CSS rulesets from declarations
 */
export declare function buildCSSRuleSets(declarations: string[], fontDeclarations: Record<string, {
    name: string;
    declarations: string[];
    language?: string;
    fontParsed: any;
}>, defaultFontToken: string, isWeb: boolean): string[];
/**
 * Everything `getCSS` emits ahead of the runtime rules. It is a pure function of
 * the config, so a per-config slot holds it across calls and SSR stops
 * regenerating every theme's variable block per request. It is NOT hoisted to
 * `createThestralUI` time: generating theme rules is what mints auto variables, so
 * doing it eagerly would renumber them whenever a process builds more than one
 * config, and the point of this cache is that nothing about the output moves.
 */
type StaticCSS = {
    /** the variable generation these were built against */
    generation: number;
    /** the config whose settings `getThemeCSSRules` read while building them */
    config: unknown;
    /** keyed by separator and whether the theme rules are in the string */
    byKey: Map<string, string>;
};
export type GetCSSState = {
    emitted?: Set<string>;
    static: StaticCSS | null;
};
/**
 * Gets all generated CSS - design system + runtime styles
 */
export declare function getCSS(themeConfig: ThemeConfig, opts: {
    separator?: string;
    sinceLastCall?: boolean;
    exclude?: 'themes' | 'design-system' | string | null;
} | undefined, state: GetCSSState, getConfigMaybe: () => unknown, getBaseCSS: () => string): string;
export {};
//# sourceMappingURL=designSystemCSS.d.ts.map