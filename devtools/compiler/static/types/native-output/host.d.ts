import type { ThestralUICompilerHostOptions } from '../compilerHost.js';
import { type CandidateInput, type CandidateResult, type MaterializedElement, type SourceEdit } from '../decisions/candidate.js';
import type { nativeExpressions } from './branches.js';
import type { NativeTextMetrics } from './styles.js';
type Imports = Extract<CandidateResult, {
    ok: true;
}>['imports'];
interface NativeHostOutput {
    options: ThestralUICompilerHostOptions;
    nativeName: 'Text' | 'View';
    nativeFastPath?: {
        imports: Imports;
        mappingLocal: string;
    };
    nativeStyleImports: Imports;
    nativeStyleSource: string;
    nativeTextScope: NativeTextMetrics | null;
    defaultViewProps: string[];
    defaultPropEdits: SourceEdit[];
    themedStyleKeys: Record<string, string> | null;
    hasDynamicStyles: boolean;
    expressions(): ReturnType<typeof nativeExpressions>;
    styleEntries: MaterializedElement['entries'];
    spreadReplacement(form: MaterializedElement['form'], entry: MaterializedElement['entries'][number]): string;
}
export declare function emitNativeHost(input: CandidateInput, output: NativeHostOutput): CandidateResult;
export {};
//# sourceMappingURL=host.d.ts.map