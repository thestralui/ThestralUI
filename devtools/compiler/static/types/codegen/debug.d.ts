import type { StyleSplit } from './branches.js';
import { type CandidateInput, type CandidateResult, type SourceEdit, type StaticConfig } from '../decisions/candidate.js';
export declare function developmentDebugInstrumentation(input: CandidateInput, result: CandidateResult, platform: CandidateInput['target'], isStyleProp: (name: string, component: CandidateInput['component']) => boolean, resolveStatic: (props: Record<string, unknown>, config: StaticConfig) => StyleSplit | null): SourceEdit[] | undefined;
//# sourceMappingURL=debug.d.ts.map