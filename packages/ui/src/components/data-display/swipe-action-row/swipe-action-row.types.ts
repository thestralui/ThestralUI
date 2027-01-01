import type { ReactNode } from 'react'
import type { RowAction as PlatformAction } from '../../../behaviors/gestures/behaviourTypes'
import type { Named } from '../../control.types'

export type RowAction = PlatformAction & {
  /** The shared action uses the accent by default. Destructive actions always use danger. */
  tone?: 'neutral' | 'accent' | 'danger'
}
export type SwipeActionRowProps = Named & {
  children: ReactNode
  action: RowAction
  onOpen?: () => void
  disabled?: boolean
  readOnly?: boolean
  /** Replace the entire system row on the web and Android. */
  fallback?: (open?: () => void) => ReactNode
}
