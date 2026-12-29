import type { ReactNode } from 'react'
import type { CardMoveOptions } from '../../../behaviors/gestures/useCardMove'

export type { AppCommand } from '../../../behaviors/commands/CommandScope'
export type { RowAction } from '../../../behaviors/gestures/behaviourTypes'

export interface CardInteractionProps extends CardMoveOptions {
  children: ReactNode
  testID?: string
}
