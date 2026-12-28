import { type CandidateInput, type CandidateResult, type MaterializedElement, type SourceEdit } from '../decisions/candidate.js';
import type { NativeTextMetrics } from './styles.js';
interface NativeDomOutput {
    domTag: string;
    primitive: string;
    primitiveModule: string;
    wrapsLiteralText: boolean;
    propsResult: {
        edits: SourceEdit[];
        additions: [string, string][];
    };
    nativeDOMStyleSource: string;
    nativeDOMMetrics: NativeTextMetrics | null;
    runtimeStyleSource: string | null;
    nativeStyleImports: Extract<CandidateResult, {
        ok: true;
    }>['imports'];
    styleEntries: MaterializedElement['entries'];
    spreadReplacement(form: MaterializedElement['form'], entry: MaterializedElement['entries'][number]): string;
}
export declare function emitNativeDom(input: CandidateInput, output: NativeDomOutput): CandidateResult;
export {};
//# sourceMappingURL=dom.d.ts.map