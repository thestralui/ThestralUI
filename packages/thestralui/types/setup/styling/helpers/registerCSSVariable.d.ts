import type { Variable, VariableVal } from '@thestralui/ui/styling/types/types';
export { autoVariables, mutatedAutoVariables, getAutoVariableCSS, getMutatedAutoVariableCSS, getOrCreateMutatedVariable, getOrCreateVariable, getVariableGeneration, getCSSVariableCacheStats, } from '@thestralui/web/styling/variables';
export declare const registerCSSVariable: (v: Variable | VariableVal) => void;
export declare const variableToCSS: (v: Variable, unitless?: boolean) => string;
//# sourceMappingURL=registerCSSVariable.d.ts.map