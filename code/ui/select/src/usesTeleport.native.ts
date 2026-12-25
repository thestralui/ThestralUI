import { getPortal } from '@thestralui/native'

export function usesTeleport(): boolean {
  return getPortal().state.type === 'teleport'
}
