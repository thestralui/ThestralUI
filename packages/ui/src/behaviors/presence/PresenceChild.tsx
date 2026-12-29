import { useConstant } from '../../hooks/use-constant'
import { PresenceContext } from './PresenceContext'
import type { PresenceContextProps } from '../../styling/types/types'
import * as React from 'react'

import type { AnimatePresenceProps, VariantLabels } from './types'

interface PresenceChildProps {
  children: React.ReactElement<any>
  isPresent: boolean
  onExitComplete?: () => void
  initial?: false | VariantLabels
  custom?: AnimatePresenceProps['custom']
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
  const cycle = React.useMemo(
    () => ({ isPresent, passThrough }),
    [isPresent, passThrough]
  )
  const pending = React.useRef<{
    cycle: typeof cycle
    notify: PresenceChildProps['onExitComplete']
  } | null>(null)

  const finish = React.useCallback(() => {
    if (!pending.current) return
    for (const complete of participants.values()) {
      if (!complete) return
    }
    const { notify } = pending.current
    pending.current = null
    notify?.()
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
    pending.current =
      !cycle.isPresent && !cycle.passThrough ? { cycle, notify: onExitComplete } : null
    return () => {
      pending.current = null
    }
  }, [cycle])
  React.useInsertionEffect(() => {
    if (pending.current) pending.current.notify = onExitComplete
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
        // A driver can settle after re-entry and a second exit of the same key.
        if (pending.current?.cycle !== cycle || !participants.has(key)) return
        participants.set(key, true)
        finish()
      },
    }),
    [id, initial, isPresent, custom, register, participants, finish, cycle]
  )

  return (
    <PresenceContext.Provider
      value={passThrough ? parent : presenceAffectsLayout ? { ...context } : context}
    >
      {children}
    </PresenceContext.Provider>
  )
})
