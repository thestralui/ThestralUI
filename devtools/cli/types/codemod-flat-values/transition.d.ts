import { type SourceFile } from 'ts-morph';
import type { Flag } from './convert.js';
import type { createProvenance } from './provenance.js';
export interface TransitionReport {
    label: string;
    line: number;
    before: string;
    after: string;
    flags: Flag[];
}
/**
 * rewrites every v2 `transition` value in the file.
 *
 * this is its own pass rather than part of a style site, because it respells
 * one value and nothing else. routing it through site assembly would pull the
 * whole element's already-migrated props back through the program printer for
 * no reason.
 */
export declare function convertTransitions(sourceFile: SourceFile, provenance: ReturnType<typeof createProvenance>, write: boolean): TransitionReport[];
//# sourceMappingURL=transition.d.ts.map