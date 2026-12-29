import type { Variable, VariableVal } from '../types.js';
export { autoVariables, mutatedAutoVariables, getAutoVariableCSS, getMutatedAutoVariableCSS, getOrCreateMutatedVariable, getOrCreateVariable, getVariableGeneration, getCSSVariableCacheStats, } from './cssVariables.js';
export declare const registerCSSVariable: (v: Variable | VariableVal) => void;
export declare const variableToCSS: (v: Variable, unitless?: boolean) => string;
//# sourceMappingURL=registerCSSVariable.d.ts.map