import { type ModifierRegistryView } from './grammar.js';
interface ContainerRequest {
    /** the media key the container measures */
    size: string;
    /** the group name the query is scoped to, or null for the nearest container */
    group: string | null;
}
interface ResolvedLegacyName {
    /** the spelling handed to the shared converter */
    canonical: string;
    /** modifiers replacing the converter's root modifier, when the split applies */
    replaceRoot: readonly string[] | null;
    /** the container the parent group element has to declare */
    container: ContainerRequest | null;
}
export type LegacyNameResolution = {
    ok: true;
    resolved: ResolvedLegacyName;
} | {
    ok: false;
    code: string;
    message: string;
};
export declare function isLegacyConditionName(name: string): boolean;
export declare function resolveLegacyName(name: string, registry: ModifierRegistryView): LegacyNameResolution;
export {};
//# sourceMappingURL=legacyNames.d.ts.map