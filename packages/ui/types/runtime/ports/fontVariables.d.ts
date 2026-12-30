import type { Variable } from '@thestralui/core/style/config/schema';
export declare let fontVariables: (parsedFont: Record<string, unknown>, registerCSSVariable: (variable: Variable) => void, variableToCSS: (variable: Variable) => string) => string[];
export declare function bindFontVariables(host: {
    fontVariables: typeof fontVariables;
}): void;
//# sourceMappingURL=fontVariables.d.ts.map