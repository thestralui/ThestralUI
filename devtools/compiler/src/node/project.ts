import {
  materializeModule as materializeGraph,
  type MaterializedModule,
} from '../core/materialize'
import { applySourceEdits } from '../adapters/source-edits'
import { parseModuleAst, yukuFactory } from '../adapters/yuku'
import type {
  CandidateFactory,
  HostResolvedProject,
  ResolvedModuleId,
} from '../core/contracts'
import { ProjectGraph as SemanticGraph } from '../core/graph'
import {
  lowerModule as lowerWithDigest,
  type LoweredModulePlan,
  type LowerModuleInput,
} from '../core/lower'
import type { ApplicableLoweredModulePlan, AppliedLoweredModule } from '../core/output'
import {
  CompilerSession as Session,
  type SessionAdapter,
  type SessionInput,
} from '../core/session'
import {
  planZeroErasure as eraseReferences,
  type ZeroErasureInput,
  type ZeroErasureResult,
} from '../core/zero'
import {
  PLAN_CACHE_SCHEMA_VERSION,
  createExternalClosureLookup,
  moduleClosureDigest,
  planCacheKey,
  type ModulePlanCache,
} from './cache'
import { moduleContentHash, sourceContentHash } from './hash'

export class ProjectGraph extends SemanticGraph {
  constructor(factory: CandidateFactory, project: HostResolvedProject) {
    super(factory, project, moduleContentHash)
  }
}

export function materializeModule(
  graph: ProjectGraph,
  id: ResolvedModuleId
): MaterializedModule {
  return materializeGraph(graph, id)
}

export function lowerModule(input: LowerModuleInput): LoweredModulePlan {
  return lowerWithDigest(input, sourceContentHash(input.source))
}

export function planZeroErasure(input: ZeroErasureInput): ZeroErasureResult {
  return eraseReferences(input, parseModuleAst(input.source, input.id))
}

/** The only compiler-core path that applies source edits and owns their source map. */
export function applyLoweredModule(
  source: string,
  id: ResolvedModuleId,
  plan: ApplicableLoweredModulePlan
): AppliedLoweredModule {
  if (plan.id !== id) {
    throw new Error(`Lowered module plan ${plan.id} cannot be applied to ${id}`)
  }
  if (plan.sourceHash !== sourceContentHash(source)) {
    throw new Error(`Lowered module plan for ${id} does not match the supplied source`)
  }
  return applySourceEdits(source, id, plan.edits)
}

export interface CompilerAdapter extends SessionAdapter {
  /**
   * Persistent per-module plan reuse across processes. Absent means the host
   * could not produce a content stamp for this project, so nothing is cached
   * rather than cached under a stamp that does not describe the config.
   */
  planCache?: { store: ModulePlanCache; stamp: string }
}

export interface CompileModuleInput extends SessionInput {
  adapter: CompilerAdapter
}

/** A build owns one graph and its external file stamps, including across watch updates. */
export class CompilerSession extends Session<CompileModuleInput> {
  constructor() {
    const graph = new ProjectGraph(yukuFactory, { modules: [] })
    const externalClosure = createExternalClosureLookup()
    super(graph, {
      lower: lowerModule,
      apply: applyLoweredModule,
      cacheEntry({ module, adapter, structuralPass }) {
        // Without a project stamp the key would be shared across unrelated configs.
        const cache = adapter.planCache
        if (!cache?.stamp) return null
        const digest = moduleClosureDigest(module.id, (id) => {
          const hash = graph.contentHash(id)
          if (!hash) return externalClosure(id)
          return {
            contentHash: hash,
            dependencies: [...graph.dependenciesOf(id), ...graph.externalImportsOf(id)],
          }
        })
        if (!digest) return null
        const { store, stamp } = cache
        const key = planCacheKey(
          {
            stamp,
            target: adapter.target,
            structuralPassHash:
              structuralPass?.versionHash ?? `${adapter.target}-noop-v1`,
          },
          module.id,
          digest
        )
        return {
          read: () => store.read(key, module.id, digest),
          write: (plan) =>
            store.write(key, {
              schemaVersion: PLAN_CACHE_SCHEMA_VERSION,
              moduleId: module.id,
              closureDigest: digest,
              plan,
            }),
        }
      },
    })
  }
}
