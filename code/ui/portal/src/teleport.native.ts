import { getPortal } from '@thestralui/native'
export { NativePortalHost, NativePortalProvider } from '@thestralui/native'

export function usesTeleport() {
  return getPortal().state.type === 'teleport'
}

export function teleportEnabled() {
  const state = getPortal().state
  return state.enabled && state.type === 'teleport'
}
