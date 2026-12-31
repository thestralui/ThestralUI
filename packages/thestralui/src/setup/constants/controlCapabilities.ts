import { checkedRuntime } from '@thestralui/ui/runtime/runtime'
import type { NativeControl } from '@thestralui/core/controls/decide'
import { controlImplementations, type Peer } from './controlCatalogue'
import {
  controlModules,
  type ControlCapabilities,
  type ControlPlatform,
  type Mobile,
  type Web,
} from './control-implementations'
import { readPlatform } from '../platform/web/environment/readPlatform'
import {
  createViewLookup,
  expoModules,
  missingRegistration,
  snapshotControls,
} from '@thestralui/expo-modules/registry'
export { controlImplementations }
export type { NativeControl } from '@thestralui/core/controls/decide'
export type { ControlCapabilities, ControlPlatform } from './control-implementations'

function registeredModules() {
  return [...controlModules, ...Object.values(expoModules)]
}

export function controlCapabilities(
  platform: ControlPlatform,
  osVersion: number | string,
  registry?: Record<string, any>,
  isPad?: boolean
): ControlCapabilities {
  return snapshotControls(registeredModules(), platform, osVersion, registry, isPad)
}

// The core bundle and an external package can load different copies of this
// module. They must agree on one immutable snapshot and one set of diagnostics.

type Runtime = {
  registry?: object
  hosts?: object
  capabilities: ControlCapabilities
  viewExists?: (module: string, view: string) => boolean
  reported: Set<string>
  failure?: Error
  listeners: Set<(failure: Error) => void>
}
const host = globalThis as typeof globalThis & {
  expo?: {
    modules?: Record<string, unknown>
    getViewConfig?: (module: string, view: string) => unknown
  }
}
export function controlRuntime(): Runtime {
  const owner = checkedRuntime()
  const previous = owner.controls as Runtime | undefined
  const registry =
    process.env.THESTRALUI_TARGET === 'web' ? undefined : host.expo?.modules
  if (previous && previous.registry === registry) return previous
  // A DOM renderer has no native view managers, even when an Expo web
  // adapter is present. Explicit capabilities still support platform previews.
  if (process.env.THESTRALUI_TARGET === 'web') {
    return (owner.controls = {
      capabilities: Object.freeze({
        platform: 'web',
        version: 0,
        liquidGlassActive: false,
        modules: Object.freeze(Object.create(null)),
      }),
      reported: new Set<string>(),
      listeners: new Set<(failure: Error) => void>(),
    })
  }
  // A listener can register while Expo is still installing. Transfer
  // that subscription only until the first real registry is available.
  const unlinked = previous?.registry ? undefined : previous
  const { platform, version, isPad } = readPlatform()
  const getViewConfig = host.expo?.getViewConfig?.bind(host.expo)
  const state: Runtime = {
    registry,
    capabilities: controlCapabilities(platform, version, registry, isPad),
    viewExists: createViewLookup(getViewConfig),
    failure: unlinked?.failure,
    reported: unlinked?.reported ?? new Set(),
    listeners: unlinked?.listeners ?? new Set(),
  }
  return (owner.controls = state)
}
export function getNativeCapabilities(): ControlCapabilities {
  return controlRuntime().capabilities
}

/** A host application can route startup and later control failures to its error boundary. */
export function onNativeControlFailure(listener: (failure: Error) => void): () => void {
  const state = controlRuntime()
  state.listeners.add(listener)
  if (state.failure) listener(state.failure)
  return () => {
    state.listeners.delete(listener)
  }
}

export function resolveControl(
  name: NativeControl,
  capabilities?: ControlCapabilities
): Mobile<Peer> | Web {
  const implementations = controlImplementations[name]
  if (capabilities === undefined) {
    // Web defaults are fixed. An explicit snapshot can still preview mobile controls.
    if (process.env.THESTRALUI_TARGET === 'web') return implementations.web
    capabilities = getNativeCapabilities()
  }
  const entry = implementations[capabilities.platform]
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
  const state = controlRuntime()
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

export function validateNativeControls(components?: readonly NativeControl[]): boolean {
  if (process.env.THESTRALUI_TARGET === 'web') return true
  if (components === undefined) {
    components = Object.keys(controlImplementations) as NativeControl[]
  }
  const { capabilities, viewExists } = controlRuntime()
  const modules = registeredModules()
  let valid = true
  for (const name of components) {
    const entry = resolveControl(name, capabilities)
    if (
      entry.kind === 'unavailable' ||
      entry.kind === 'web' ||
      !modules.some((key) => key === entry.module)
    )
      continue
    const missing = missingRegistration(capabilities.modules, entry, viewExists)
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
