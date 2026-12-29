import type { Theme as GeneratedTheme, ThemeNames } from './generated.js';
import type { AuthoredTheme } from './themeTypes.js';
export { themes } from './generated.js';
export type { Theme as GeneratedTheme, Themes as GeneratedThemes, ThemeNames, } from './generated.js';
export type Theme = AuthoredTheme<GeneratedTheme>;
export type Themes = Record<ThemeNames, Theme>;
export { colorTokens, tailwindColors, tokens, type ColorTokenName } from './tokens.js';
//# sourceMappingURL=index.d.ts.map