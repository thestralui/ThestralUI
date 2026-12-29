import { getPortal } from '../../../styling/ports/native-controls'

export function usesTeleport(): boolean {
  return getPortal().state.type === 'teleport'
}
