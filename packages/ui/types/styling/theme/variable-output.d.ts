import type { Variable, VariableVal } from '../types/types.js';
export declare let registerCSSVariable: (v: Variable | VariableVal) => void;
export declare let variableToCSS: (v: Variable, unitless?: boolean) => string;
export declare function bindStylingThemeVariableOutput(host: {
    registerCSSVariable: typeof registerCSSVariable;
    variableToCSS: typeof variableToCSS;
}): void;
//# sourceMappingURL=variable-output.d.ts.map