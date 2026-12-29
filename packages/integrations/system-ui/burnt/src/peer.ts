type Burnt = typeof import('burnt')

type BurntPeer = {
  readonly enabled: boolean
  readonly toast: Burnt['toast'] | null
  readonly dismissAllAlerts: Burnt['dismissAllAlerts'] | null
}

// The opt-in registration itself must not evaluate a native peer.
export function createBurntPeer(): BurntPeer {
  let peer: Burnt | null | undefined
  function load() {
    if (peer !== undefined) return peer
    try {
      peer = require('burnt')
    } catch {
      peer = null
    }
    return peer
  }

  return {
    get enabled() {
      return !!load()
    },
    get toast() {
      return load()?.toast ?? null
    },
    get dismissAllAlerts() {
      return load()?.dismissAllAlerts ?? null
    },
  }
}
