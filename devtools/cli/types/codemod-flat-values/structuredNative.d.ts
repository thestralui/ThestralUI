import { type Expression } from 'ts-morph';
import { type ModifierRegistryView } from './grammar.js';
export interface StructuredNativeClassification {
    payload: string | null;
    blocked: {
        code: string;
        detail: string;
    } | null;
}
/**
 * The migration table is intentionally property-shaped. A structured value
 * stays in its natural React Native representation until a condition forces it
 * into one flat string program.
 */
export declare function classifyStructuredNativeValue(property: string, expression: Expression, source: string, registry: ModifierRegistryView): StructuredNativeClassification | null;
//# sourceMappingURL=structuredNative.d.ts.map