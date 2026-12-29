import type { PresenceContextProps } from '../../styling/types/types'
import * as React from 'react'

export const PresenceContext: React.Context<PresenceContextProps | null> =
  React.createContext<PresenceContextProps | null>(null)

export const ResetPresence = (props: {
  children?: React.ReactNode
  disabled?: boolean
  disable?: boolean
}): React.ReactNode => {
  const parent = React.useContext(PresenceContext)
  return (
    <PresenceContext.Provider value={(props.disabled ?? props.disable) ? parent : null}>
      {props.children}
    </PresenceContext.Provider>
  )
}
