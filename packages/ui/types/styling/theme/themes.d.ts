import type { ThemeParsed } from '../types/types.js';
import { highContrastName, getHighContrastValues, type ContrastThemes } from '@thestralui/core/theme/inheritance';
export { highContrastName, getHighContrastValues };
export declare function addHighContrastThemes(themes: Record<string, ThemeParsed>, overrides: ContrastThemes): void;
export { copyAuthoredThemeScheme, getAuthoredThemeScheme, setAuthoredThemeScheme, } from '@thestralui/core/theme/scheme';
export declare const themeSchemeSelectorPrefix = ".tm_scheme_";
export declare function ensureThemeVariable(theme: any, key: string): void;
//# sourceMappingURL=themes.d.ts.map