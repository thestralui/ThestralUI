import type { CreateThestralUIProps, ThemeParsed, Variable } from '../types/types.js';
export declare function getSharedThemeCSSRule(colorTokens: Record<string, Variable>, keys: Iterable<string>): string | undefined;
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
export declare function getThemeCSSRules(props: ThemeCSSProps): string[];
export {};
//# sourceMappingURL=getThemeCSSRules.d.ts.map