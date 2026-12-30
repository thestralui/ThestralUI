import { createBurntPeer } from '@thestralui/burnt/peer'
import { setupBurnt as installBurnt } from '../native/burntState'

export function setupBurnt(): void {
  installBurnt(createBurntPeer)
}
