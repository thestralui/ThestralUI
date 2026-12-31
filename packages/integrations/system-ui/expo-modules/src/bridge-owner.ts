import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls'

export function createBridgeOwner(ids: WeakMap<object, number>): BridgeOwner {
  const active = new Set<() => void>()
  return {
    next(bridge) {
      const id = (ids.get(bridge) ?? 0) + 1
      ids.set(bridge, id)
      return id
    },
    track(release) {
      const remove = () => {
        if (active.delete(remove)) release()
      }
      active.add(remove)
      return remove
    },
    dispose() {
      for (const release of active) release()
    },
  }
}
