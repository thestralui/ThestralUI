import type { Variable } from '@thestralui/core/style/config/schema';
export declare let getOrCreateVariable: (value: unknown) => Variable;
export declare function bindCssVariables(host: {
    getOrCreateVariable: typeof getOrCreateVariable;
}): void;
//# sourceMappingURL=cssVariables.d.ts.map