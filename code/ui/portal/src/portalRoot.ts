import { createContext, useContext } from 'react'

// Each native modal has its own window. Teleport resolves names globally,
// so a second host named "root" would also capture the presenting screen.
export const PortalRootContext = /* @__PURE__ */ createContext('root')

function useNativeHostName(name = 'root') {
  const root = useContext(PortalRootContext)
  return name === 'root' ? root : name
}

export const usePortalHostName =
  process.env.THESTRALUI_TARGET === 'web' ? (name = 'root') => name : useNativeHostName
