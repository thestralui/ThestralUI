import type { HostModuleInput, ResolvedModuleId } from './contracts'
import type { GraphInvalidation, ProjectGraph } from './graph'
import type {
  CompilerLoweringHost,
  CompilerTarget,
  LowerModuleInput,
  LoweredModulePlan,
  StructuralModulePass,
} from './lower'
import { materializeModule, type MaterializedModule } from './materialize'
import type { AppliedLoweredModule } from './output'

export interface SessionAdapter {
  target: CompilerTarget
  projectGeneration: string
  host: CompilerLoweringHost
  load(id: ResolvedModuleId): Promise<HostModuleInput | null>
  /**
   * Runs after a module is materialized and before it lowers, once per uncached
   * compile. The frontend evaluates component modules the host does not know
   * yet here (element and styled() base provenance outside the configured
   * `components`), so lowering never meets an import it could have resolved.
   */
  prepare?(module: MaterializedModule): Promise<void>
}

export interface SessionInput {
  module: HostModuleInput
  adapter: SessionAdapter
  structuralPass?: StructuralModulePass
}

export interface CompilerSessionResult {
  plan: LoweredModulePlan
  output: AppliedLoweredModule
  invalidatedIds: ResolvedModuleId[]
}

interface CacheEntry {
  read(): Promise<{ plan: LoweredModulePlan } | null>
  write(plan: LoweredModulePlan): Promise<void>
}

interface SessionServices<Input> {
  lower(input: LowerModuleInput): LoweredModulePlan
  apply(
    source: string,
    id: ResolvedModuleId,
    plan: LoweredModulePlan
  ): AppliedLoweredModule
  cacheEntry?(input: Input): CacheEntry | null
}

/**
 * Bundler-neutral compiler state. The adapter owns module resolution and loading;
 * the session only accepts canonical host-resolved module records.
 */
export class CompilerSession<Input extends SessionInput> {
  readonly #graph: ProjectGraph
  readonly #services: SessionServices<Input>
  #queue: Promise<unknown> = Promise.resolve()

  constructor(graph: ProjectGraph, services: SessionServices<Input>) {
    this.#graph = graph
    this.#services = services
  }

  compile(input: Input): Promise<CompilerSessionResult> {
    const operation = this.#queue.then(() => this.#compile(input))
    this.#queue = operation.catch(() => undefined)
    return operation
  }

  update(module: HostModuleInput): Promise<ResolvedModuleId[]> {
    return this.#enqueue(() => this.#graph.updateModule(module).invalidatedIds)
  }

  has(id: ResolvedModuleId): boolean {
    return this.#graph.contentHash(id) !== null
  }

  dependentsOf(id: ResolvedModuleId): ResolvedModuleId[] {
    return this.#graph.dependentsOf(id)
  }

  remove(id: ResolvedModuleId): Promise<GraphInvalidation> {
    return this.#enqueue(() => this.#graph.removeModule(id))
  }

  parseCount(id: ResolvedModuleId): number {
    return this.#graph.parseCount(id)
  }

  #enqueue<T>(operation: () => T | Promise<T>): Promise<T> {
    const queued = this.#queue.then(operation)
    this.#queue = queued.catch(() => undefined)
    return queued
  }

  async #compile(input: Input): Promise<CompilerSessionResult> {
    const { module, adapter, structuralPass } = input
    const invalidated = new Set<ResolvedModuleId>()
    await this.#install(module, adapter, new Set(), invalidated)
    const entry = this.#services.cacheEntry?.(input)
    const cached = entry ? await entry.read() : null
    let plan = cached?.plan
    if (!plan) {
      const materialized = materializeModule(this.#graph, module.id)
      if (adapter.prepare) await adapter.prepare(materialized)
      plan = this.#services.lower({
        module: materialized,
        source: module.source,
        target: adapter.target,
        host: adapter.host,
        options: { projectGeneration: adapter.projectGeneration },
        structuralPass,
      })
    }
    if (entry && !cached) await entry.write(plan)
    return {
      plan,
      output: this.#services.apply(module.source, module.id, plan),
      invalidatedIds: [...invalidated].sort(),
    }
  }

  async #install(
    module: HostModuleInput,
    adapter: SessionAdapter,
    visited: Set<ResolvedModuleId>,
    invalidated: Set<ResolvedModuleId>
  ): Promise<void> {
    if (visited.has(module.id)) return
    visited.add(module.id)

    for (const dependency of module.imports) {
      if (dependency.external || this.has(dependency.resolvedId)) continue
      const loaded = await adapter.load(dependency.resolvedId)
      if (loaded) {
        await this.#install(loaded, adapter, visited, invalidated)
      }
    }

    const update = this.#graph.updateModule(module)
    for (const id of update.invalidatedIds) invalidated.add(id)
  }
}
