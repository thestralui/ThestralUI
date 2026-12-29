import type { ComponentType } from 'react'
import type { NativeControl } from '../../../../core/src/controls/decide'

type HostResolution = { Host: ComponentType<unknown> } | { Host: null; failure: string }
type Registration = { module: string; view?: string }
type Control =
  | { kind: 'web' }
  | { kind: 'unavailable' }
  | ({ kind: 'drawn'; reason: string } & Registration)
  | ({ kind: 'native' } & Registration)

export interface ControlHosts {
  controlHost<Props = any>(name: NativeControl): ComponentType<Props> | null
  selectTriggerHost<Props = any>(): ComponentType<Props> | null
}

export function createControlHosts({
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
}: {
  guardDrawnControl(name: NativeControl, reason: string): boolean
  nativeControlFailure(name: NativeControl, reason: string): void
  resolveControl(name: NativeControl): Control
  validateNativeControls(names: readonly NativeControl[]): boolean
}): ControlHosts {
  const hosts = new Map<string, HostResolution>()

  /** Resolve a linked view once, at initialization of the requested native control. */
  function controlHost<Props = any>(name: NativeControl): ComponentType<Props> | null {
    return registeredHost<Props>(name)
  }

  // The drawn trigger and the system picker share Select's registration,
  // but only its trigger needs to preserve Fabric's button trait.
  function selectTriggerHost<Props = any>(): ComponentType<Props> | null {
    return registeredHost<Props>('Select', 'SelectTriggerView')
  }

  function registeredHost<Props>(
    name: NativeControl,
    companion?: 'SelectTriggerView'
  ): ComponentType<Props> | null {
    // The compiler evaluates styled exports in Node, where there is no native
    // runtime. This is never a render path and must not populate the host cache.
    if (process.env.IS_STATIC === 'is_static') return null
    const entry = resolveControl(name)
    if (entry.kind === 'drawn' && !guardDrawnControl(name, entry.reason)) return null
    if (entry.kind === 'web' || entry.kind === 'unavailable' || !entry.view) {
      nativeControlFailure(name, 'No native view is registered for this control.')
      return null
    }
    const view = companion ?? entry.view
    const key = entry.module + '.' + view
    const cached = hosts.get(key)
    let result = cached
    if (!result) {
      if (!validateNativeControls([name])) return null
      try {
        const Host = require('expo-modules-core').requireNativeViewManager(
          entry.module,
          view
        )
        if (!Host) throw new Error('View manager is missing')
        result = { Host }
      } catch (error) {
        result = {
          Host: null,
          failure:
            'Could not load ' + key + '. Link and rebuild the app. ' + String(error),
        }
      }
    }
    // Report under each caller's name. Development throws before caching a failure.
    if (!result.Host) nativeControlFailure(name, result.failure)
    if (!cached) hosts.set(key, result)
    return result.Host as ComponentType<Props> | null
  }

  return { controlHost, selectTriggerHost }
}
