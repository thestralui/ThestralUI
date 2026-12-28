import type { ResolvedModuleId } from '../core/contracts.js';
import { type AppliedLoweredModule, type SourceEdit } from '../core/output.js';
/** Apply validated UTF-16 edits and map every generated segment to its source. */
export declare function applySourceEdits(source: string, id: ResolvedModuleId, edits: readonly SourceEdit[]): AppliedLoweredModule;
//# sourceMappingURL=source-edits.d.ts.map