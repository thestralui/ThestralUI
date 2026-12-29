import { type SourceFile } from 'ts-morph';
import type { Flag } from './convert.js';
import type { createProvenance } from './provenance.js';
export interface SheetFrameReport {
    label: string;
    line: number;
    before: string;
    after: string;
    flags: Flag[];
}
/**
 * Rewrites every provable `Sheet.Frame` element in the file. In write mode the
 * source is edited in place, one element at a time: an edit forgets every node
 * in the file, so each round re-reads the file for the next Frame.
 */
export declare function convertSheetFrames(sourceFile: SourceFile, provenance: ReturnType<typeof createProvenance>, write: boolean): SheetFrameReport[];
//# sourceMappingURL=sheetAnatomy.d.ts.map