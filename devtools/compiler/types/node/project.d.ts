import { type MaterializedModule } from '../core/materialize.js';
import type { CandidateFactory, HostResolvedProject, ResolvedModuleId } from '../core/contracts.js';
import { ProjectGraph as SemanticGraph } from '../core/graph.js';
import { type LoweredModulePlan, type LowerModuleInput } from '../core/lower.js';
import type { ApplicableLoweredModulePlan, AppliedLoweredModule } from '../core/output.js';
import { CompilerSession as Session, type SessionAdapter, type SessionInput } from '../core/session.js';
import { type ZeroErasureInput, type ZeroErasureResult } from '../core/zero.js';
import { type ModulePlanCache } from './cache.js';
export declare class ProjectGraph extends SemanticGraph {
    constructor(factory: CandidateFactory, project: HostResolvedProject);
}
export declare function materializeModule(graph: ProjectGraph, id: ResolvedModuleId): MaterializedModule;
export declare function lowerModule(input: LowerModuleInput): LoweredModulePlan;
export declare function planZeroErasure(input: ZeroErasureInput): ZeroErasureResult;
/** The only compiler-core path that applies source edits and owns their source map. */
export declare function applyLoweredModule(source: string, id: ResolvedModuleId, plan: ApplicableLoweredModulePlan): AppliedLoweredModule;
export interface CompilerAdapter extends SessionAdapter {
    /**
     * Persistent per-module plan reuse across processes. Absent means the host
     * could not produce a content stamp for this project, so nothing is cached
     * rather than cached under a stamp that does not describe the config.
     */
    planCache?: {
        store: ModulePlanCache;
        stamp: string;
    };
}
export interface CompileModuleInput extends SessionInput {
    adapter: CompilerAdapter;
}
/** A build owns one graph and its external file stamps, including across watch updates. */
export declare class CompilerSession extends Session<CompileModuleInput> {
    constructor();
}
//# sourceMappingURL=project.d.ts.map