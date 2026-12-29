/**
 * Native implementation backed by the ThestralUIRegistry Nitro HybridObject.
 * The C++ engine commits style updates directly to Fabric's ShadowTree via
 * UIManager::updateShadowTree (RN >= 0.81), with zero React re-renders.
 */
import type { ThestralUIRegistry } from './specs/ThestralUIRegistry.nitro'
import type {
  LinkHandle,
  RegistryStats,
  ViewSlots,
  ViewStateSnapshot,
  ViewStateUpdate,
} from './types'
import type { NativeStyleEngine } from '../../../../contracts/src/styling/mounted-styles'
import { processStyleColors } from './processStyleColors.native'

/** Full engine surface: typed Nitro methods plus the raw-JSI methods. */
interface Engine extends ThestralUIRegistry {
  link(
    shadowNode: unknown,
    table: ViewSlots | number,
    scopeId: string,
    commitNow: boolean
  ): number
  linkTables(
    shadowNodes: unknown[],
    tableIds: number[],
    scopeIndexes: number[],
    scopes: string[]
  ): void
  applyViewStates(entries: ViewStateUpdate[]): void
  setTableState(tableId: number, state: string, props: Record<string, unknown>): void
  getViewState(id: number): ViewStateSnapshot | null
}

export interface NativeRegistry extends NativeStyleEngine {
  isAvailable(): boolean
  getStats(): RegistryStats
  getViewState(id: number): ViewStateSnapshot | null
  link(
    ref: unknown,
    table: ViewSlots | number,
    scopeId?: string,
    commitNow?: boolean
  ): LinkHandle | null
}

/**
 * Extract the opaque ShadowNode JSI wrapper from a Fabric host component ref.
 */
function getShadowNode(ref: unknown): unknown | null {
  if (!ref || typeof ref !== 'object') return null
  const record = ref as {
    __internalInstanceHandle?: { stateNode?: { node?: unknown } }
    stateNode?: { node?: unknown }
  }
  // a host ref, or the fiber a discovery walk passes straight through
  return (
    record.__internalInstanceHandle?.stateNode?.node ?? record.stateNode?.node ?? null
  )
}

/**
 * Nitro hybrid views parse props only from JSI values (their component
 * descriptor uses the JSI RawPropsParser), so the folly props this engine
 * commits, like React Native's own setNativeProps, abort in them. Every
 * Nitro view declares its `hybridRef` prop; those hosts stay unlinked and
 * re-theme through React renders.
 */
function isNitroHybridView(ref: unknown): boolean {
  const config = (ref as { __viewConfig?: { validAttributes?: object } })?.__viewConfig
  return !!config?.validAttributes && 'hybridRef' in config.validAttributes
}

// The compiler and apps without the binary must be able to import the entry.
// Probe once per installation, only when a caller asks for the engine.
export function createNativeRegistry(): NativeRegistry {
  let engine: Engine | null | undefined
  let initError: unknown

  function loadEngine() {
    if (engine !== undefined) return engine
    try {
      const { NitroModules } =
        require('react-native-nitro-modules') as typeof import('react-native-nitro-modules')
      engine = NitroModules.createHybridObject<ThestralUIRegistry>(
        'ThestralUIRegistry'
      ) as Engine
    } catch (error) {
      engine = null
      initError = error
    }
    return engine
  }

  function getEngine(): Engine {
    const loaded = loadEngine()
    if (loaded) return loaded
    const detail = initError instanceof Error ? ` ${initError.message}` : ''
    throw new Error(
      `[@thestralui/native-registry] ThestralUIRegistry failed to initialize; is react-native-nitro-modules installed and the app rebuilt?${detail}`
    )
  }

  return {
    isAvailable: () => loadEngine() !== null,
    processStyleColors,
    /**
     * Link a mounted view to the engine. Captures the ShadowNode once, returns
     * a handle keyed by the engine-issued id: unlink never re-derives anything
     * from the ref, so a torn-down ref cannot leave a stale entry behind.
     *
     * `table` is either the view's own slots or the id of a shared table filled
     * by setTableState; every view of one compiler mapping links the same table,
     * so linking sends no props at all. `commitNow` commits the view's active
     * state once, for a host whose render raced a scope change. Props arrive in
     * engine form, already through processStyleColors.
     */
    link(
      ref: unknown,
      table: ViewSlots | number,
      scopeId = '',
      commitNow = false
    ): LinkHandle | null {
      if (isNitroHybridView(ref)) return null
      const node = getShadowNode(ref)
      if (!node) return null

      const e = getEngine()
      const id = e.link(node, table, scopeId, commitNow)
      let unlinked = false
      return {
        id,
        unlink: () => {
          if (unlinked) return
          unlinked = true
          e.unlink(id)
        },
      }
    },

    /**
     * Link many host views to shared tables in one native call. Entry i links
     * refs[i] to table tableIds[i] under scope scopes[scopeIndexes[i]]. A host
     * already linked to a table moves to its new entry, and the engine drops
     * linked views that left the tree, so table links need no unlink. The refs
     * are React Native host components (never Nitro views, see link).
     */
    linkTables(
      refs: unknown[],
      tableIds: number[],
      scopeIndexes: number[],
      scopes: string[]
    ): void {
      const nodes = new Array(refs.length)
      for (let i = 0; i < refs.length; i++) {
        nodes[i] = getShadowNode(refs[i])
      }
      getEngine().linkTables(nodes, tableIds, scopeIndexes, scopes)
    },

    /** Unlink by an id from link. Safe to call twice. */
    unlink(id: number): void {
      getEngine().unlink(id)
    },

    /**
     * Batched per-view state selection: cold entries carry `props` (computed by
     * the caller, colors already processed via processStyleColors), warm entries
     * just name the state. One native commit for the whole batch.
     */
    applyViewStates(entries: ViewStateUpdate[]): void {
      if (entries.length === 0) return
      getEngine().applyViewStates(entries)
    },

    /**
     * Fill one state of a shared table. Every view linked to the table reads it;
     * views already showing that state commit the new props. Props arrive in
     * engine form, already through processStyleColors.
     */
    setTableState(tableId: number, state: string, props: Record<string, unknown>): void {
      getEngine().setTableState(tableId, state, props)
    },

    setStateName(stateName, scopeId = '') {
      getEngine().setStateName(scopeId, stateName)
    },
    removeScope(scopeId) {
      getEngine().removeScope(scopeId)
    },
    getViewState(id) {
      return loadEngine()?.getViewState(id) ?? null
    },
    getStats() {
      const loaded = loadEngine()
      if (!loaded) return { viewCount: 0, commitCount: 0, missCount: 0 }
      return {
        viewCount: loaded.getViewCount(),
        commitCount: loaded.getCommitCount(),
        missCount: loaded.getMissCount(),
      }
    },
  }
}
