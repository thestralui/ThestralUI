import { createContext, useContext, useSyncExternalStore } from 'react'

const subscribe = () => () => {}

export const ClientOnlyContext: React.Context<boolean> = createContext(false)

export const ClientOnly = ({
  children,
  enabled,
}: {
  children: React.ReactNode
  enabled?: boolean
}): React.ReactNode => {
  const existingValue = useContext(ClientOnlyContext)
  const active = enabled ?? existingValue
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  if (active && !hydrated && process.env.THESTRALUI_TARGET !== 'native') return null
  return (
    <ClientOnlyContext.Provider value={active}>{children}</ClientOnlyContext.Provider>
  )
}
