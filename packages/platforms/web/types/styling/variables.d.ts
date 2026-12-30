import type { Variable, VariableVal } from '@thestralui/core/style/config/schema';
export declare const getVariableGeneration: () => number;
export declare function registerVariable(key: unknown, v: Variable | VariableVal): void;
export declare const autoVariables: Variable[];
export declare const getAutoVariableCSS: () => string;
export declare const getOrCreateVariable: (val: any) => Variable;
export declare const mutatedAutoVariables: Variable[];
export declare const getMutatedAutoVariableCSS: () => string;
export declare const getOrCreateMutatedVariable: (val: any) => Variable;
/** cache-generation sizes for development diagnostics and behavior probes */
export declare const getCSSVariableCacheStats: () => {
    auto: number;
    autoDeclarations: number;
    mutated: number;
    mutatedDeclarations: number;
    autoRetainedBytes: number;
    autoCSSBytes: number;
};
//# sourceMappingURL=variables.d.ts.map