import type { HostModuleInput, ResolvedModuleId } from './contracts.js';
import type { GraphInvalidation, ProjectGraph } from './graph.js';
import type { CompilerLoweringHost, CompilerTarget, LowerModuleInput, LoweredModulePlan, StructuralModulePass } from './lower.js';
import { type MaterializedModule } from './materialize.js';
import type { AppliedLoweredModule } from './output.js';
export interface SessionAdapter {
    target: CompilerTarget;
    projectGeneration: string;
    host: CompilerLoweringHost;
    load(id: ResolvedModuleId): Promise<HostModuleInput | null>;
    /**
     * Runs after a module is materialized and before it lowers, once per uncached
     * compile. The frontend evaluates component modules the host does not know
     * yet here (element and styled() base provenance outside the configured
     * `components`), so lowering never meets an import it could have resolved.
     */
    prepare?(module: MaterializedModule): Promise<void>;
}
export interface SessionInput {
    module: HostModuleInput;
    adapter: SessionAdapter;
    structuralPass?: StructuralModulePass;
}
export interface CompilerSessionResult {
    plan: LoweredModulePlan;
    output: AppliedLoweredModule;
    invalidatedIds: ResolvedModuleId[];
}
interface CacheEntry {
    read(): Promise<{
        plan: LoweredModulePlan;
    } | null>;
    write(plan: LoweredModulePlan): Promise<void>;
}
interface SessionServices<Input> {
    lower(input: LowerModuleInput): LoweredModulePlan;
    apply(source: string, id: ResolvedModuleId, plan: LoweredModulePlan): AppliedLoweredModule;
    cacheEntry?(input: Input): CacheEntry | null;
}
/**
 * Bundler-neutral compiler state. The adapter owns module resolution and loading;
 * the session only accepts canonical host-resolved module records.
 */
export declare class CompilerSession<Input extends SessionInput> {
    #private;
    constructor(graph: ProjectGraph, services: SessionServices<Input>);
    compile(input: Input): Promise<CompilerSessionResult>;
    update(module: HostModuleInput): Promise<ResolvedModuleId[]>;
    has(id: ResolvedModuleId): boolean;
    dependentsOf(id: ResolvedModuleId): ResolvedModuleId[];
    remove(id: ResolvedModuleId): Promise<GraphInvalidation>;
    parseCount(id: ResolvedModuleId): number;
}
export {};
//# sourceMappingURL=session.d.ts.map