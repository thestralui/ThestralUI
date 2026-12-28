import type { PropMappedValue } from './styleSchema.js';
type StyleOperations<Accumulator> = {
    isWeb: boolean;
    stylePropsTransform: object;
    createTransformAccumulator: () => Accumulator;
    addTransformValue: (accumulator: Accumulator, key: string, value: any) => void;
    finalizeTransformAccumulator: (accumulator: Accumulator) => any;
    expandStyle: (key: string, value: any) => PropMappedValue;
    normalizeValueWithProperty: (value: any, key: string) => any;
    transformsToString: (value: object[]) => string;
    fixStyles: (style: Record<string, any>) => void;
};
/**
 * This is what you want to run before Object.assign() a style onto another.
 * It does the following:
 *   1. Shorthands into longhands, px = paddingHorizontal
 *   2. Expands flex, borderColor and other properties that can expand into sub-parts
 *   3. Preserves original-value provenance across expanded longhands
 */
export declare function normalizeStyle<TransformAccumulator extends object>(operations: StyleOperations<TransformAccumulator>, originalValues: Record<string, any> | undefined, style: Record<string, any>, disableNormalize?: boolean, mergeTransforms?: boolean): {
    style: Record<string, any>;
    originalValues: Record<string, any> | undefined;
};
export {};
//# sourceMappingURL=normalizeStyleRules.d.ts.map