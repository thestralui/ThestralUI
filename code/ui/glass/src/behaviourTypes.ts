import type { ReactNode } from 'react'
import type { CardMoveOptions } from './useCardMove'

export type { AppCommand } from './CommandScope'
export type { RowAction } from './gestureTypes'

export interface CardInteractionProps extends CardMoveOptions {
  children: ReactNode
  testID?: string
}
