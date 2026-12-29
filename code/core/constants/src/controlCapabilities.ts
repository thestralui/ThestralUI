import type { NativeControl } from './controlDecisions'
import {
  controlImplementations,
  registered,
  type ControlCapabilities,
  type ControlPlatform,
  type Mobile,
  type Web,
} from './controlHosts'
import { readPlatform } from './readPlatform'
export type { NativeControl } from './controlDecisions'
export {
  controlImplementations,
  type ControlCapabilities,
  type ControlPlatform,
} from './controlHosts'

// Expo's module registry is a host object. Snapshot the known keys individually,
// including non-enumerable entries, once the native runtime has initialized.
export function controlCapabilities(
  platform: ControlPlatform,
  osVersion: number | string,
  registry: Record<string, any> = {},
  isPad?: boolean
): ControlCapabilities {
  const version = Number.parseFloat(String(osVersion)) || 0
  const modules: Record<string, any> = Object.create(null)
  // Burnt remains an optional peer. Snapshot its event emitter when linked
  // without requiring it at startup in applications that do not use Toast.
  for (const name of [...registered, 'Burnt']) {
    const host = registry[name]
    if (host != null) modules[name] = host
  }
  return Object.freeze({
    platform,
    version,
    modules: Object.freeze(modules),
    isPad,
    liquidGlassActive:
      platform === 'ios' &&
      version >= 26 &&
      modules.ThestralGlass?.liquidGlassActive === true,
  })
}

// The core bundle and an external package can load different copies of this
// module. They must agree on one immutable snapshot and one set of diagnostics.
const runtimeKey = Symbol.for('@thestralui/native-controls/runtime/1')
type Runtime = {
  capabilities: ControlCapabilities
  viewExists?: (module: string, view: string) => boolean
  reported: Set<string>
  failure?: Error
  listeners: Set<(failure: Error) => void>
}
const host = globalThis as typeof globalThis & {
  [runtimeKey]?: WeakMap<object, Runtime>
  expo?: {
    modules?: Record<string, unknown>
    getViewConfig?: (module: string, view: string) => unknown
  }
}
let startup: Runtime | undefined
let unlinked: Runtime | undefined
function runtime(): Runtime {
  if (startup) return startup
  // A DOM renderer has no native view managers, even when an Expo web
  // adapter is present. Explicit capabilities still support platform previews.
  if (process.env.THESTRALUI_TARGET === 'web') {
    return (startup = {
      capabilities: Object.freeze({
        platform: 'web',
        version: 0,
        liquidGlassActive: false,
        modules: Object.freeze(Object.create(null)),
      }),
      reported: new Set(),
      listeners: new Set(),
    })
  }
  const runtimes = (host[runtimeKey] ??= new WeakMap<object, Runtime>())
  const registry = host.expo?.modules
  // Media listeners can run while Expo is still installing. Keep diagnostics
  // for an unlinked host, but only pin a snapshot to a real registry.
  if (!registry && unlinked) return unlinked
  const existing = registry && runtimes.get(registry)
  if (existing) return (startup = existing)
  const { platform, version, isPad } = readPlatform()
  const getViewConfig = host.expo?.getViewConfig?.bind(host.expo)
  const views = new Map<string, boolean>()
  const state: Runtime = {
    capabilities: controlCapabilities(platform, version, registry, isPad),
    // Expo's view-manager loader can return a wrapper even when the view is
    // absent from a linked module. Check the native registration once per view.
    viewExists: getViewConfig
      ? (module, view) => {
          const key = module + '.' + view
          if (!views.has(key)) views.set(key, getViewConfig(module, view) != null)
          return views.get(key)!
        }
      : undefined,
    reported: unlinked?.reported ?? new Set(),
    listeners: unlinked?.listeners ?? new Set(),
  }
  if (!registry) return (unlinked = state)
  runtimes.set(registry, state)
  return (startup = state)
}
export function getNativeCapabilities(): ControlCapabilities {
  return runtime().capabilities
}

/** A host application can route startup and later control failures to its error boundary. */
export function onNativeControlFailure(listener: (failure: Error) => void): () => void {
  const state = runtime()
  state.listeners.add(listener)
  if (state.failure) listener(state.failure)
  return () => {
    state.listeners.delete(listener)
  }
}

export function resolveControl(
  name: NativeControl,
  capabilities: ControlCapabilities = getNativeCapabilities()
): Mobile | Web {
  const entry = controlImplementations[name][capabilities.platform]
  return typeof entry === 'function' ? entry(capabilities) : entry
}

export function nativeControlFailure(component: string, reason: string): void {
  reportFailure(component, reason)
}

function reportFailure(component: string, reason: string, view?: string) {
  const { platform } = getNativeCapabilities()
  const message = '[ThestralUI] ' + component + ' on ' + platform + ': ' + reason
  if (process.env.NODE_ENV !== 'production') throw new Error(message)
  // A shared view can leave several different controls blank. Name each one,
  // but keep one diagnostic for app-wide adapters and imperative bridges.
  const bridge = reason.match(/^Missing native module [^. ]+/)?.[0]
  const key = view ? message : (bridge ?? message)
  const state = runtime()
  if (!state.reported.has(key)) {
    state.reported.add(key)
    if (view && bridge) state.reported.add(bridge)
    const failure = new Error(message)
    state.failure ??= failure
    // A bridge may include application data in a rejection. Keep details
    // on the application-owned listener and out of production device logs.
    console.error('[ThestralUI] Native control failed. See onNativeControlFailure.')
    for (const listener of state.listeners) listener(failure)
  }
}

export function validateNativeControls(
  components: readonly NativeControl[] = Object.keys(
    controlImplementations
  ) as NativeControl[]
): boolean {
  if (process.env.THESTRALUI_TARGET === 'web') return true
  const { capabilities, viewExists } = runtime()
  let valid = true
  for (const name of components) {
    const entry = resolveControl(name, capabilities)
    if (
      entry.kind === 'unavailable' ||
      entry.kind === 'web' ||
      !registered.some((key) => key === entry.module)
    )
      continue
    const module = capabilities.modules[entry.module]
    let missing: string | undefined
    if (!module) missing = entry.module
    else if (entry.view && viewExists && !viewExists(entry.module, entry.view))
      missing = entry.module + '.' + entry.view
    else if (entry.method && typeof module[entry.method] !== 'function')
      missing = entry.module + '.' + entry.method
    if (missing) {
      valid = false
      reportFailure(
        name,
        'Missing native module ' + missing + '. Link it and rebuild the app.',
        entry.view
      )
    }
  }
  return valid
}
