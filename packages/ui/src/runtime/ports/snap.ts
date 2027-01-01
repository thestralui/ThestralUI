import type { ConnectSnap } from '@thestralui/contracts/rendering/snap'

export let connectSnap: ConnectSnap

export function bindSnap(host: ConnectSnap) {
  connectSnap = host
}
