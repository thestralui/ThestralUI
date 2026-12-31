import { currentRuntime, getRuntime, runtimeState } from '@thestralui/ui/runtime/runtime'
import type {
  NativeViewStateUpdate,
  NativeStyleEngineLinkHandle,
  NativeStyleThemeMapping,
  NativeStyleEngine,
} from '@thestralui/contracts/styling/mounted-styles'
export type {
  NativeStyleEngineLinkHandle,
  NativeViewStateUpdate,
  NativeStyleEngineSlots,
  NativeStyleThemeMapping,
  NativeStyleEngine,
} from '@thestralui/contracts/styling/mounted-styles'
/**
 * Injectable native style engine.
 *
 * When set (native only), eligible leaf components link their
 * host view to the engine and theme changes commit styles straight to the
 * native ShadowTree with zero React re-renders. The engine contract matches
 * `@thestralui/nitro-style-engine`; core stays free of any native dependency and
 * web builds never set an engine.
 *
 * Batching: one theme cascade fires many per-view updates synchronously; a
 * microtask flush folds them into a single applyViewStates call, which the
 * engine commits in one ShadowTree transaction.
 */

import { getVariableValue } from '@thestralui/ui/styling/createVariable'

import { createHostDiscovery, hostKey } from '@thestralui/nitro-style-engine/discovery'
import { normalizeNativeStyle, createViewStateBatch } from './mounted-styles'
export { normalizeNativeStyle, nativeTextInputColorProps } from './mounted-styles'

interface ResolvedMappingState {
  theme: object
  /** raw resolved values, what React renders through RN's own style normalizer */
  renderProps: Record<string, unknown>
  /** engine transport form after processStyleColors, never handed back to React */
  nativeProps: Record<string, unknown>
}

interface CompiledMapping {
  mapping: NativeStyleThemeMapping
  states: Map<string, ResolvedMappingState>
  /** the engine table every view of this mapping links to */
  tableId: number
  /** the resolved state last sent to the engine table, per state name */
  sent: Map<string, ResolvedMappingState>
}

type LinkedRef = { nativeLink?: NativeStyleEngineLinkHandle | null }

// An engine and its instrumentation can be supplied before a view mounts.
// Registration needs no mapping cache, host discovery or pending work.
type NativeStyleSetup = {
  installed?: NativeStyleEngine | null
  engine?: NativeStyleEngine | null
  disabled?: boolean
  listener?: ((entries: NativeViewStateUpdate[]) => void) | null
}

function styleSetup() {
  const runtime = process.env.THESTRALUI_TARGET === 'web' ? runtimeState() : getRuntime()
  return (runtime.nativeStyleSetup ??= {}) as NativeStyleSetup
}

function createNativeStyles() {
  const setup = styleSetup()
  const owner = {
    get engine() {
      return setup.engine ?? null
    },
    scopeStates: new Map<string, { name: string; theme: object }>(),
    mappingKeys: new WeakMap<object, string>(),
    compiledMappings: new Map<string, CompiledMapping>(),
    // Linked mappings outlive memo-generation rollovers.
    scopeMappings: new Map<string, Set<CompiledMapping>>(),
    nextTableId: 1,
    pendingHosts: [] as unknown[],
    pendingStates: [] as NativeStyleLinkState[],
    idleFlush: undefined as number | undefined,
    linkedHostState: new WeakMap<object, NativeStyleLinkState>(),
    links: new Set<LinkedRef>(),
    discovery:
      process.env.THESTRALUI_TARGET === 'web'
        ? undefined
        : createHostDiscovery(linkNativeStyleHost, queueIdleFlush),
    batch: createViewStateBatch((): NativeStyleEngine | null => owner.engine),
    reset() {
      const { engine } = owner
      if (engine) {
        for (const id of owner.scopeStates.keys()) engine.removeScope(id)
      }
      for (const ref of owner.links) {
        ref.nativeLink?.unlink()
        ref.nativeLink = null
      }
      owner.links.clear()
      owner.compiledMappings.clear()
      owner.scopeMappings.clear()
      owner.pendingHosts = []
      owner.pendingStates = []
      owner.discovery?.reset()
      owner.linkedHostState = new WeakMap()
      owner.batch.reset()
      if (owner.idleFlush != null && typeof cancelIdleCallback === 'function') {
        cancelIdleCallback(owner.idleFlush)
      }
      owner.idleFlush = undefined
    },
    dispose() {
      owner.reset()
      owner.batch.setNativeStyleEngineFlushListener(null)
      owner.scopeStates.clear()
      setup.engine = setup.installed = setup.listener = null
    },
  }
  owner.batch.setNativeStyleEngineFlushListener(setup.listener ?? null)
  return owner
}

type NativeStyles = ReturnType<typeof createNativeStyles>

function nativeStyles() {
  return (getRuntime().nativeStyles ??= createNativeStyles()) as NativeStyles
}

function activeStyles() {
  return currentRuntime()?.nativeStyles as NativeStyles | undefined
}

function getCompiledMapping(
  owner: NativeStyles,
  mapping: NativeStyleThemeMapping
): CompiledMapping {
  const { mappingKeys, compiledMappings } = owner
  let key = mappingKeys.get(mapping)
  if (!key) {
    key = JSON.stringify(
      Object.keys(mapping)
        .sort()
        .map((styleKey) => [styleKey, mapping[styleKey]])
    )
    mappingKeys.set(mapping, key)
  }
  let compiled = compiledMappings.get(key)
  if (!compiled) {
    compiled = {
      mapping,
      states: new Map(),
      tableId: owner.nextTableId++,
      sent: new Map(),
    }
    if (compiledMappings.size >= 10_000) {
      compiledMappings.clear()
    }
    compiledMappings.set(key, compiled)
  }
  return compiled
}

function resolveCompiledMapping(
  owner: NativeStyles,
  compiled: CompiledMapping,
  stateName: string,
  theme: Record<string, unknown>
): ResolvedMappingState {
  const cached = compiled.states.get(stateName)
  if (cached?.theme === theme) return cached

  let renderProps: Record<string, unknown> = {}
  for (const styleKey in compiled.mapping) {
    const value = theme[compiled.mapping[styleKey]]
    renderProps[styleKey] = value === undefined ? null : getVariableValue(value)
  }
  renderProps = normalizeNativeStyle(renderProps, true)
  // the engine's color form (srgb maps for Fabric's C++ parser) must not flow
  // back through React: RN's JS style normalizer misreads it
  const nativeProps = owner.engine?.processStyleColors(renderProps) ?? renderProps
  if (compiled.states.size >= 10_000) {
    compiled.states.clear()
  }
  const resolved: ResolvedMappingState = { theme, renderProps, nativeProps }
  compiled.states.set(stateName, resolved)
  return resolved
}

/** resolves one state of a mapping and sends it to the engine table once */
function syncTableState(
  owner: NativeStyles,
  compiled: CompiledMapping,
  stateName: string,
  theme: Record<string, unknown>
): void {
  const resolved = resolveCompiledMapping(owner, compiled, stateName, theme)
  if (compiled.sent.get(stateName) === resolved) return
  compiled.sent.set(stateName, resolved)
  owner.engine!.setTableState(compiled.tableId, stateName, resolved.nativeProps)
}

export function setNativeStyleEngine(next: NativeStyleEngine | null): void {
  const setup = styleSetup()
  setup.installed = next
  if (setup.disabled) next = null
  if ((setup.engine ?? null) === next) return
  const owner = process.env.THESTRALUI_TARGET === 'web' ? activeStyles() : nativeStyles()
  owner?.reset()
  setup.engine = next
  if (next && owner) {
    for (const [scopeId, state] of owner.scopeStates) {
      next.setStateName(state.name, scopeId)
    }
  }
}

export function configureNativeStyleEngine(nextEnabled: boolean): void {
  const setup = styleSetup()
  if ((setup.disabled ?? false) === !nextEnabled) return
  setup.disabled = !nextEnabled
  setNativeStyleEngine(setup.installed ?? null)
}

export function getNativeStyleEngine(): NativeStyleEngine | null {
  return (
    (currentRuntime()?.nativeStyleSetup as NativeStyleSetup | undefined)?.engine ?? null
  )
}

export function updateNativeStyleScope(
  scopeId: string,
  stateName: string,
  theme: object
): void {
  const owner = nativeStyles()
  const { scopeStates, scopeMappings, engine } = owner
  const previous = scopeStates.get(scopeId)
  if (previous?.name === stateName && previous.theme === theme) return
  // pending views rendered the outgoing state: link them before it changes
  flushNativeStyleLinks()
  scopeStates.set(scopeId, { name: stateName, theme })

  if (process.env.THESTRALUI_TARGET !== 'web' && engine) {
    // one table entry per mapping, never per view: a state name resolves to
    // one theme, so every scope showing it reads the same table entry
    const linked = scopeMappings.get(scopeId)
    if (linked) {
      for (const compiled of linked) {
        syncTableState(owner, compiled, stateName, theme as Record<string, unknown>)
      }
    }
  }
  engine?.setStateName(stateName, scopeId)
}

export function removeNativeStyleScope(scopeId: string): void {
  const owner = activeStyles()
  if (!owner?.scopeStates.delete(scopeId)) return
  const { scopeStates, scopeMappings, engine } = owner
  // a <Theme> removes and re-adds its scope in one commit whenever its state
  // changes; only a scope still gone after that commit drops its mappings
  if (process.env.THESTRALUI_TARGET !== 'web') {
    queueMicrotask(() => {
      if (!scopeStates.has(scopeId)) scopeMappings.delete(scopeId)
    })
  }
  engine?.removeScope(scopeId)
}

export function resolveNativeStyleMapping(
  mapping: NativeStyleThemeMapping,
  stateName: string,
  theme: Record<string, unknown>
): Record<string, unknown> {
  const owner = nativeStyles()
  return resolveCompiledMapping(
    owner,
    getCompiledMapping(owner, mapping),
    stateName,
    theme
  ).renderProps
}

/**
 * what a host rendered: one mapping under one scope state. every host of a
 * compiled component that rendered that state shares one record, so a mount
 * allocates nothing to link
 */
export interface NativeStyleLinkState {
  mapping: NativeStyleThemeMapping
  scopeId: string
  stateName: string
  theme: Record<string, unknown>
}

export function createNativeStyleLinkState(
  mapping: NativeStyleThemeMapping,
  scopeId: string,
  stateName: string,
  theme: Record<string, unknown>
): NativeStyleLinkState {
  return { mapping, scopeId, stateName, theme }
}

// views link lazily: a mount only records its host and the state it rendered,
// and the engine links every pending view in one call before a scope next
// changes. linking exists for theme switches, so a mount pays nothing native.
// nothing unlinks: the engine drops views that left the tree when it links, so
// an unmount costs nothing either.
//
// a callback ref per themed host is most of the render cost (react calls it
// on every mount). the first mounts still attach one, and that ref records
// the react root. once the root is known, compiled hosts omit the ref and a
// later flush walks the root for hosts whose style array was registered here.
// that walk runs once the JS thread idles after the render that needs it, so a
// theme switch only walks when it lands before that idle.
const maxPendingHosts = 4096

export function registerNativeStyle(style: object, state: NativeStyleLinkState): void {
  activeStyles()?.discovery?.register(style, state)
}

/** true once a host ref has captured a react root that is still mounted */
export function nativeStyleMountMode(): 'discover' | 'ref' {
  return activeStyles()?.discovery?.mode() ?? 'ref'
}

/** records the react root from a host ref, when the instance carries a fiber */
export function captureNativeStyleRoot(node: unknown): void {
  activeStyles()?.discovery?.capture(node)
}

function queueIdleFlush() {
  const owner = activeStyles()
  if (!owner || owner.idleFlush != null) return
  owner.idleFlush = requestIdleCallback(() => {
    owner.idleFlush = undefined
    if (activeStyles() === owner) flushNativeStyleLinks()
  })
}

function addScopeMapping(
  owner: NativeStyles,
  scopeId: string,
  compiled: CompiledMapping
) {
  const { scopeMappings } = owner
  let linked = scopeMappings.get(scopeId)
  if (!linked) scopeMappings.set(scopeId, (linked = new Set()))
  linked.add(compiled)
}

/** links every pending view in one engine call */
export function flushNativeStyleLinks(): void {
  // The web wrapper uses the themed fallback and never enqueues a host.
  // Keep scope notifications, but don't ship the Fabric tree walker to DOM.
  if (process.env.THESTRALUI_TARGET === 'web') return
  const owner = activeStyles()
  if (!owner) return
  owner.discovery?.flush()
  if (!owner.pendingHosts.length) return
  const { pendingHosts: hosts, pendingStates: states, engine } = owner
  owner.pendingHosts = []
  owner.pendingStates = []
  if (!engine) return
  const tableIds: number[] = new Array(hosts.length)
  const scopeIndexes: number[] = new Array(hosts.length)
  const scopes: string[] = []
  let last: NativeStyleLinkState | undefined
  let tableId = 0
  let scopeIndex = 0
  for (let i = 0; i < hosts.length; i++) {
    const state = states[i]!
    if (state !== last) {
      last = state
      const compiled = getCompiledMapping(owner, state.mapping)
      // the table must hold the state each view rendered before the switch
      syncTableState(owner, compiled, state.stateName, state.theme)
      addScopeMapping(owner, state.scopeId, compiled)
      tableId = compiled.tableId
      scopeIndex = scopes.indexOf(state.scopeId)
      if (scopeIndex === -1) scopeIndex = scopes.push(state.scopeId) - 1
    }
    tableIds[i] = tableId
    scopeIndexes[i] = scopeIndex
  }
  engine.linkTables(hosts, tableIds, scopeIndexes, scopes)
}

/** records a mounted host for linking. a host attaching twice links once */
export function linkNativeStyleHost(host: unknown, state: NativeStyleLinkState): void {
  const owner = activeStyles()
  if (process.env.THESTRALUI_TARGET === 'web' || !owner?.engine || host == null) return
  const { engine, linkedHostState, scopeStates, pendingHosts, pendingStates } = owner
  const key = hostKey(host as object)
  const linked = linkedHostState.get(key)
  if (linked && linked.mapping === state.mapping && linked.scopeId === state.scopeId) {
    return
  }
  linkedHostState.set(key, state)
  // a scope can advance (layout effect) after a concurrent render captured its
  // theme but before that render's host attaches. link that host now against
  // the live scope state and have the engine commit it once to correct the
  // stale React commit.
  const live = scopeStates.get(state.scopeId)
  if (live && (live.name !== state.stateName || live.theme !== state.theme)) {
    const compiled = getCompiledMapping(owner, state.mapping)
    syncTableState(owner, compiled, live.name, live.theme as Record<string, unknown>)
    addScopeMapping(owner, state.scopeId, compiled)
    engine.link(host, compiled.tableId, state.scopeId, true)
    return
  }
  pendingHosts.push(host)
  pendingStates.push(state)
  if (pendingHosts.length >= maxPendingHosts) queueIdleFlush()
}

/** memo-generation and live-owner sizes for development diagnostics and probes */
export const getNativeStyleEngineCacheStats = () => {
  const { scopeMappings, compiledMappings } = nativeStyles()
  const active = new Set([...scopeMappings.values()].flatMap((linked) => [...linked]))
  return {
    mappings: compiledMappings.size,
    activeMappings: active.size,
    states: [...new Set([...compiledMappings.values(), ...active])].reduce(
      (total, compiled) => total + compiled.states.size,
      0
    ),
  }
}

export function setNativeStyleEngineFlushListener(
  cb: ((entries: NativeViewStateUpdate[]) => void) | null
) {
  styleSetup().listener = cb
  activeStyles()?.batch.setNativeStyleEngineFlushListener(cb)
}

function linkedStyles() {
  return activeStyles() ?? (getNativeStyleEngine() ? nativeStyles() : undefined)
}

export function queueNativeViewState(entry: NativeViewStateUpdate) {
  linkedStyles()?.batch.queueNativeViewState(entry)
}

export function supersedeNativeViewStates(id: number) {
  activeStyles()?.batch.supersedeNativeViewStates(id)
}

/**
 * Host-ref hook for createComponent: links eligible mounted hosts to the
 * engine, unlinks on detach. `nativeStyleUpdate` presence is the per-render
 * eligibility signal; a host that mounts ineligible simply never links.
 */
export function updateNativeStyleLink(
  ref: {
    nativeLink?: NativeStyleEngineLinkHandle | null
    nativeStyleUpdate?: unknown
    nativePushedKeys?: Set<string>
    nativeHost?: unknown
    nativeResync?: () => void
  },
  host: unknown
): void {
  const owner = linkedStyles()
  if (ref.nativeLink) {
    owner?.links.delete(ref)
    ref.nativeLink.unlink()
    ref.nativeLink = null
  }
  if (host && owner?.engine && ref.nativeStyleUpdate) {
    ref.nativeLink = owner.engine.link(host, {})
    if (ref.nativeLink) owner.links.add(ref)
    if (host !== ref.nativeHost) {
      ref.nativeHost = host
      ref.nativePushedKeys = undefined
    } else if (ref.nativeLink && ref.nativePushedKeys?.size) {
      // the same native view returning from a hidden subtree (freeze, activity)
      // still shows its last push, and react's commit only diffs against
      // react's own props, so a theme change made while hidden never reached it
      ref.nativeResync?.()
    }
  }
}
