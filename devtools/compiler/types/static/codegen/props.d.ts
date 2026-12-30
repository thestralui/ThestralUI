import { type CandidateInput, type MaterializedElement, type SourceEdit } from '../decisions/candidate.js';
export declare function spreadNonStyleReplacement(form: MaterializedElement['form'], entry: MaterializedElement['entries'][number], isPropIgnored: (name: string) => boolean, rewriteProp: (name: string, value: unknown) => [string, unknown]): string;
/**
 * Granular edits inside a compiled-call props object. Whole-span replacement would
 * also cover the children property, so nested candidates could never both commit.
 */
export declare function compiledPropsEdits(input: CandidateInput, styleEntries: MaterializedElement['entries'], replacement: string, spreadReplacement?: (entry: MaterializedElement['entries'][number]) => string): SourceEdit[] | null;
export declare function unusedIdentifier(source: string, base: string): string;
export declare function serializedProps(form: MaterializedElement['form'], props: readonly [name: string, value: string][]): string;
export declare function isSerializableStyle(value: unknown): boolean;
export declare function replaceTag(element: MaterializedElement, content: string): SourceEdit[];
export declare function jsxPropsEdits(element: MaterializedElement, entries: MaterializedElement['entries'], attributes: string, spreadReplacement?: (form: 'jsx', entry: MaterializedElement['entries'][number]) => string): SourceEdit[];
//# sourceMappingURL=props.d.ts.map