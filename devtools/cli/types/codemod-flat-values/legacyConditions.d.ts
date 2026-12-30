import type { ModifierRegistryView, ParsedClause } from '@thestralui/core/style-grammar/tooling';
export declare const pseudoToModifier: Readonly<Record<string, string>>;
export interface ConvertLegacyConditionOptions {
    registry: ModifierRegistryView;
}
interface LegacyConditionContribution {
    prop: string;
    clause: ParsedClause;
}
export interface LegacyConditionError {
    code: string;
    path: string;
    message: string;
}
export interface LegacyConditionResult {
    contributions: LegacyConditionContribution[];
    errors: LegacyConditionError[];
}
export declare function convertLegacyConditionProp(propName: string, value: unknown, options: ConvertLegacyConditionOptions): LegacyConditionResult | null;
export {};
//# sourceMappingURL=legacyConditions.d.ts.map