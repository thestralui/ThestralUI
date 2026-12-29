// Compiled styling links mounted hosts through the optional Nitro style engine.
export interface NativeStyleEngineLinkHandle {
  id: number
  unlink: () => void
}

export interface NativeViewStateUpdate {
  id: number
  state: string
  props?: Record<string, unknown>
}

export interface NativeStyleEngineSlots {
  state?: Record<string, Record<string, unknown>>
}

export type NativeStyleThemeMapping = Record<string, string>

export interface NativeStyleEngine {
  /**
   * links a mounted host. `table` is a shared table id from setTableState
   * (compiler mappings) or per-view slots (runtime views driven through
   * applyViewStates). `commitNow` commits the table's active state for the
   * view once, for a host whose render raced a scope change.
   */
  link(
    ref: unknown,
    table: NativeStyleEngineSlots | number,
    scopeId?: string,
    commitNow?: boolean
  ): NativeStyleEngineLinkHandle | null
  /**
   * links many mounted hosts to shared tables in one call: entry i links
   * refs[i] to tableIds[i] under scopes[scopeIndexes[i]]. a host already
   * linked moves to its new entry, and the engine drops linked views that
   * have left the tree, so table links are never unlinked by id
   */
  linkTables(
    refs: unknown[],
    tableIds: number[],
    scopeIndexes: number[],
    scopes: string[]
  ): void
  /** unlinks an id from link with per-view slots */
  unlink(id: number): void
  /**
   * fills one state of a shared table, read by every view linked to it;
   * views already showing that state commit the new props
   */
  setTableState(tableId: number, state: string, props: Record<string, unknown>): void
  applyViewStates(entries: NativeViewStateUpdate[]): void
  processStyleColors(props: Record<string, unknown>): Record<string, unknown>
  setStateName(stateName: string, scopeId?: string): void
  removeScope(scopeId: string): void
}
