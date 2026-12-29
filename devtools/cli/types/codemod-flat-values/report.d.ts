import type { SiteReport } from './convert.js';
import type { FunctionalVariantReport } from './functionalVariants.js';
import type { SheetFrameReport } from './sheetAnatomy.js';
import type { TransitionReport } from './transition.js';
export interface FileReport {
    file: string;
    sites: SiteReport[];
    functionalVariants: FunctionalVariantReport[];
    sheetFrames: SheetFrameReport[];
    transitions: TransitionReport[];
}
export interface ReportSummary {
    sites: number;
    clean: number;
    needsRelocation: number;
    unknownHost: number;
    ineligible: number;
    flagged: number;
    warnings: number;
    /** sites with nothing to convert until the runtime catches up */
    waiting: number;
    ignoredFiles: number;
    functionalVariantSites: number;
    functionalVariantConverted: number;
    functionalVariantFlagged: number;
    functionalVariantFlags: Record<string, number>;
    sheetFrames: number;
    /** rewritten, but with a spread or a styled target a human has to place */
    sheetFramesFlagged: number;
    transitions: number;
    /** v2 transitions the pass could not read statically */
    transitionsFlagged: number;
}
export declare function renderReport(files: readonly FileReport[], corpus: readonly string[], registryDiagnostics: readonly string[], ignoredFiles?: number, write?: boolean): {
    text: string;
    summary: ReportSummary;
};
//# sourceMappingURL=report.d.ts.map