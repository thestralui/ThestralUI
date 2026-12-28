import { type CandidateInput, type CandidateResult, type MaterializedElement } from './candidate.js';
export declare function classifyHostProps(input: CandidateInput, platform: CandidateInput['target'], domTag: string | undefined, isResolvedProp: (name: string) => boolean, isInvalidHostStyleProp: (name: string, component: CandidateInput['component']) => boolean): Extract<CandidateResult, {
    ok: false;
}> | {
    ok: true;
    isPropIgnored(name: string): boolean;
    spreadReplacement(form: MaterializedElement['form'], entry: MaterializedElement['entries'][number]): string;
    styleEntries: MaterializedElement['entries'];
};
//# sourceMappingURL=hostProps.d.ts.map