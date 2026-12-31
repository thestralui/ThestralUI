import type { createThestralUICompilerHost } from '../compilerHost.js';
import type { LoadedComponents } from '../node/bundleConfig.js';
type Host = ReturnType<typeof createThestralUICompilerHost>;
export type CandidateInput = Parameters<Host['lowerCandidate']>[0];
export type CandidateResult = ReturnType<Host['lowerCandidate']>;
export type SourceEdit = Extract<CandidateResult, {
    ok: true;
}>['edits'][number];
export type MaterializedElement = CandidateInput['element'];
export type StaticConfig = LoadedComponents['nameToInfo'][string]['staticConfig'];
export type PropEntry = Extract<MaterializedElement['entries'][number], {
    kind: 'prop';
}>;
export type DynamicStyleEntry = PropEntry & {
    /** A member of the element's style object, lowered like the direct prop of its name. */
    styleMember?: true;
};
type Rejected = Extract<CandidateResult, {
    ok: false;
}>;
type ZeroRule = NonNullable<Rejected['bailout']['zeroRule']>;
export declare function canFlatten(config: StaticConfig, target: 'web' | 'native'): boolean;
export declare function staticObject(value: unknown): value is Record<string, unknown>;
export declare function bailout(input: CandidateInput, code: 'local/unsupported-target' | 'local/dynamic-style-value' | 'local/unsafe-style-spread' | 'local/style-resolution-failed' | 'local/unsupported-child', message: string, span?: MaterializedElement['span'], zero?: {
    rule: ZeroRule;
    message?: string;
}, prop?: string): Rejected;
interface PropRules {
    platform: CandidateInput['target'];
    mayUseNativeDesign: boolean;
    isStyleProp: Host['isStyleProp'];
    canLowerConditionalStyleProp: Host['isStyleProp'];
    domStyleAttributes: ReadonlyMap<string, string>;
    nativeInputTypes: readonly string[];
}
export declare function readCandidateProps(input: CandidateInput, rules: PropRules): Rejected | {
    ok: true;
    props: Record<string, unknown>;
    dynamicStyleEntries: DynamicStyleEntry[];
    styleObjectStatic: Record<string, unknown> | null;
    componentOnlyProp(name: string): {
        unknown: boolean;
        span: MaterializedElement['span'] | undefined;
    };
};
export {};
//# sourceMappingURL=candidate.d.ts.map