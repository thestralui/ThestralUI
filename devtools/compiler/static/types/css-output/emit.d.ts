import { type BranchResolver, type StyleSplit } from '../codegen/branches.js';
import { type CandidateInput, type CandidateResult, type DynamicStyleEntry, type MaterializedElement, type SourceEdit } from '../decisions/candidate.js';
import type { CssPlan } from './plan.js';
export declare function jsxClassName(value: string): string;
export declare function objectClassName(value: string): string;
interface CssOutput extends BranchResolver {
    plan: CssPlan;
    split: StyleSplit;
    props: Record<string, unknown>;
    domStyleProgram?: MaterializedElement['entries'][number];
    styleEntries: MaterializedElement['entries'];
    spreadReplacement(form: MaterializedElement['form'], entry: MaterializedElement['entries'][number]): string;
    tagEdits: SourceEdit[];
    webPropEdits: SourceEdit[];
    additions: [string, string][];
    extract(split: StyleSplit, props: Record<string, unknown>, includeRuntimeBase: boolean): {
        className: string;
        css: string[];
    };
    resolveStyleHandle(value: Record<string, unknown>): StyleSplit | null;
    frontendClassDomain(entry: DynamicStyleEntry, component: CandidateInput['component']): string[] | null;
}
export declare function emitCss(input: CandidateInput, output: CssOutput): CandidateResult;
export {};
//# sourceMappingURL=emit.d.ts.map