import { setupDragSession } from '../../drag'
import type { SwipeActionRowProps as AdaptiveProps } from '@thestralui/ui/components/data-display/swipe-action-row/swipe-action-row.types'

setupDragSession()

export { SameStyleRow as SwipeActionRow } from '@thestralui/ui/components/data-display/swipe-action-row/swipe-action-row.drawn'
export type { RowAction } from '@thestralui/ui/components/data-display/swipe-action-row/swipe-action-row.types'
export type SwipeActionRowProps = Omit<AdaptiveProps, 'native'>
