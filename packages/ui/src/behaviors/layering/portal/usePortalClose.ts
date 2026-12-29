import { createContext, useContext, useLayoutEffect, useState } from 'react'

// Back is delivered to the enclosing Android Modal rather than BackHandler.
// Keep the open descendants in presentation order, local to each window.
type CloseRequest = () => void
const ParentRequests = createContext<Set<CloseRequest> | null>(null)

export function usePortalClose(
  visible: boolean,
  onRequestClose: CloseRequest | undefined,
  useEvent: (request: CloseRequest) => CloseRequest
) {
  const parent = useContext(ParentRequests)
  const [handlers] = useState(() => new Set<CloseRequest>())
  const [requests] = useState(() => new Set<CloseRequest>())
  const dismiss = useEvent(() => {
    const child = Array.from(requests).at(-1) ?? Array.from(handlers).at(-1)
    if (child) child()
    else onRequestClose?.()
  })
  const active = visible && !!onRequestClose
  useLayoutEffect(() => {
    if (!parent || !active) return
    parent.add(dismiss)
    return () => {
      parent.delete(dismiss)
    }
  }, [active, dismiss, parent])

  return { handlers, requests, active, dismiss }
}

export { ParentRequests }
