import { useConstant } from '@thestralui/use-constant'
import { PresenceContext } from '@thestralui/use-presence'
import type { PresenceContextProps } from '@thestralui/web'
import * as React from 'react'

import type { VariantLabels } from './types'

interface PresenceChildProps {
  children: React.ReactElement<any>
  isPresent: boolean
  onExitComplete?: () => void
  initial?: false | VariantLabels
  custom?: any
  presenceAffectsLayout?: boolean
  passThrough?: boolean
}

export const PresenceChild = React.memo(function PresenceChild({
  children,
  initial,
  isPresent,
  onExitComplete,
  presenceAffectsLayout,
  custom,
  passThrough,
}: PresenceChildProps) {
  const parent = React.useContext(PresenceContext)
  const id = React.useId()
  const participants = useConstant(() => new Map<string, boolean>())
  const pending = React.useRef<(() => void) | undefined>(undefined)

  const finish = React.useCallback(() => {
    if (!pending.current) return
    for (const complete of participants.values()) {
      if (!complete) return
    }
    const notify = pending.current
    pending.current = undefined
    notify()
  }, [participants])

  const register = React.useCallback(
    (key: string) => {
      participants.set(key, false)
      return () => {
        if (participants.delete(key)) finish()
      }
    },
    [finish, participants]
  )

  // Install the new cycle before the drivers can synchronously finish in layout.
  React.useInsertionEffect(() => {
    participants.forEach((_, key) => participants.set(key, false))
    pending.current = !isPresent && !passThrough ? onExitComplete : undefined
    return () => {
      pending.current = undefined
    }
  }, [isPresent, passThrough])
  React.useInsertionEffect(() => {
    if (pending.current) pending.current = onExitComplete
  })
  React.useEffect(finish, [finish, isPresent, passThrough])

  const context = React.useMemo(
    (): PresenceContextProps => ({
      id,
      initial,
      isPresent,
      custom,
      register,
      onExitComplete(key) {
        if (!participants.has(key)) return
        participants.set(key, true)
        finish()
      },
    }),
    [id, initial, isPresent, custom, register, participants, finish]
  )

  return (
    <PresenceContext.Provider
      value={passThrough ? parent : presenceAffectsLayout ? { ...context } : context}
    >
      {children}
    </PresenceContext.Provider>
  )
})
