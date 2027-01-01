import { createContext, useContext } from 'react'
import { allPortalHosts, portalListeners } from './constants'

// Standalone hosts keep the public registry. Each provider with a root host
// owns a separate namespace so mounting a second app cannot steal its items.
export const WebPortalContext = /* @__PURE__ */ createContext({
  allPortalHosts,
  portalListeners,
  rootHostName: 'root',
  hostHistory: new Map<string, Set<NonNullable<ReturnType<typeof allPortalHosts.get>>>>(),
})

// Each native modal has its own window. Teleport resolves names globally,
// so a second host named "root" would also capture the presenting screen.
export const PortalRootContext = /* @__PURE__ */ createContext('root')

function useNativeHostName(name = 'root') {
  const root = useContext(PortalRootContext)
  return name === 'root' ? root : name
}

export const usePortalHostName =
  process.env.THESTRALUI_TARGET === 'web' ? (name = 'root') => name : useNativeHostName

// A full-window Portal changes the coordinate space of its descendants,
// even when Fabric still reports their parent at the original location.
export const NativePortalFrame = /* @__PURE__ */ createContext<string | null>(null)

// The installed renderer belongs to a mounted provider. Late setup affects
// the next app root without moving items away from this root's live host.
export const PortalRendererContext = /* @__PURE__ */ createContext<boolean | undefined>(
  undefined
)
export const ManagedHostsContext = createContext<{
  owners: ReadonlyMap<string, readonly { id: string; managed: boolean }[]>
  isRoot: boolean
  modalCounts?: ReadonlyMap<string, number>
  markModal?(name: string): () => void
  register(name: string, id: string, managed: boolean): () => void
} | null>(null)
