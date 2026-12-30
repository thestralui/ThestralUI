import type { CreateThestralUIProps, Variable } from '@thestralui/ui/styling/types/types';
import { buildCSSRuleSets as buildRules, getCSS as renderCSS, type GetCSSState, type ThemeConfig } from '@thestralui/web/styling/design-system';
export { createFontCSS, type GetCSSState } from '@thestralui/web/styling/design-system';
export declare function buildCSSRuleSets(declarations: string[], fonts: Parameters<typeof buildRules>[1], defaultFontToken?: string): string[];
export declare function getCSS(theme: ThemeConfig, opts: Parameters<typeof renderCSS>[1], state: GetCSSState): string;
/**
 * Generates CSS for tokens - registers CSS variables and builds declaration strings
 */
export declare function createTokenCSS(tokens: Record<string, Record<string, Variable>>, shouldTokenCategoryHaveUnits: (category: string) => boolean): string[];
/**
 * Generates theme CSS rules
 */
export declare function createThemeCSS(dedupedThemes: Array<{
    names: string[];
    theme: any;
}>, configIn: CreateThestralUIProps, colorTokens?: Record<string, Variable>): string[];
//# sourceMappingURL=createDesignSystem.d.ts.map