import { createBurntPeer } from './burntPeer'
import { setupBurnt } from './burntState'

function setup(): void {
  setupBurnt(createBurntPeer)
}

setup()
