import { type JsxOpeningElement, type JsxSelfClosingElement, type ObjectLiteralExpression } from 'ts-morph';
import type { ContainerPlan } from './containers.js';
import { type ConversionReason, type ConversionTargets, type HostView, type ModifierRegistryView } from './grammar.js';
export type SiteKind = 'jsx' | 'styled';
export interface Flag {
    code: string;
    detail: string;
}
/** one converted flat prop, as the report suggests writing it */
interface EmittedProgram {
    name: string;
    /** the flat program text, with `${...}` where the source was dynamic */
    value: string;
    dynamic: boolean;
}
interface ConversionFinding {
    property: string;
    verdict: 'needs-relocation' | 'unknown-host' | 'ineligible';
    reasons: readonly ConversionReason[];
}
export interface SiteReport {
    kind: SiteKind;
    label: string;
    line: number;
    before: string;
    after: string;
    programs: EmittedProgram[];
    /** semantic or host constraints that make an otherwise valid rewrite unsafe */
    assessments: ConversionFinding[];
    assessmentVerdict: 'clean' | ConversionFinding['verdict'];
    /** non-blocking configuration risks the codemod cannot verify */
    warnings: Flag[];
    /** the site cannot be converted correctly without a human */
    flags: Flag[];
    /** values left authored because they belong to another migration */
    inventory: Flag[];
    /** conversions the runtime cannot read yet, so they are not offered */
    pending: Flag[];
    notes: string[];
    /** legacy condition props the conversion could not remove */
    legacyLeft: number;
}
type JsxElementWithAttributes = JsxOpeningElement | JsxSelfClosingElement;
export declare function convertJsxSite(opening: JsxElementWithAttributes, registry: ModifierRegistryView, containers: ContainerPlan, targets: ConversionTargets, host: HostView | undefined, write?: boolean): SiteReport | null;
export declare function convertStyleObject(object: ObjectLiteralExpression, kind: SiteKind, label: string, registry: ModifierRegistryView, containers: ContainerPlan, targets: ConversionTargets, host: HostView | undefined, write?: boolean): SiteReport | null;
export {};
//# sourceMappingURL=convert.d.ts.map