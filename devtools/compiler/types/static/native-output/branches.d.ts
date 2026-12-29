import { type BranchResolver, type StyleSplit } from '../codegen/branches.js';
import { type CandidateInput, type CandidateResult, type DynamicStyleEntry } from '../decisions/candidate.js';
interface NativeBranches extends BranchResolver {
    split: StyleSplit;
    dynamicStyleEntries: DynamicStyleEntry[];
    directStyleName(name: string, component: CandidateInput['component']): string | null;
    shapeOf(entry: DynamicStyleEntry): 'domain' | 'number' | null;
    containsThemeRef(value: unknown): boolean;
    needsMeasuredCorners(style: Record<string, unknown>): boolean;
    serializeNativeStyle(style: unknown): string;
    nativeStyleSource: string;
    themedStyleKeys: Record<string, string> | null;
}
export declare function nativeExpressions(input: CandidateInput, branches: NativeBranches): Extract<CandidateResult, {
    ok: false;
}> | {
    ok: true;
    expressions: string[];
    styleParts: string[];
};
export {};
//# sourceMappingURL=branches.d.ts.map