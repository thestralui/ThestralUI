import {
  getNativeCapabilities,
  nativeControlFailure,
  resolveControl,
  type NativeControl,
} from './controlCapabilities'

export function guardDrawnControl(
  component: NativeControl,
  reason: string,
  mode: 'native' | 'same-style' = 'native'
): boolean {
  // Same-style controls are always valid on the web. Static web builds have
  // no native host to validate and need no bridge lookup for this path.
  if (process.env.THESTRALUI_TARGET === 'web' || mode === 'same-style') return true
  if (getNativeCapabilities().platform === 'web') return true
  const entry = resolveControl(component)
  if (entry.kind === 'drawn' && entry.reason === reason) return true
  nativeControlFailure(component, 'drawn control entered native mode (' + reason + ')')
  return false
}
