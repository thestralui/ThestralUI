import {
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
  type NativeControl,
} from '@thestralui/constants'
import type { ComponentType } from 'react'

const hosts = new Map<string, ComponentType<unknown> | null>()

/** Resolve a linked view once, at initialization of the requested native control. */
export function controlHost<Props = any>(
  name: NativeControl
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
  const view = entry.view
  const key = entry.module + '.' + view
  if (hosts.has(key)) return hosts.get(key) as ComponentType<Props> | null
  if (!validateNativeControls([name])) return null
  let Host: ComponentType<unknown> | null = null
  try {
    Host = require('expo-modules-core').requireNativeViewManager(entry.module, view)
    if (!Host) throw new Error('View manager is missing')
  } catch (error) {
    nativeControlFailure(
      name,
      'Could not load ' + key + '. Link and rebuild the app. ' + String(error)
    )
  }
  hosts.set(key, Host)
  return Host as ComponentType<Props> | null
}
