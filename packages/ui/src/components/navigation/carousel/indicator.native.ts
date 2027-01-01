import { useDirection } from '../../../hooks/use-direction'
import { createPageIndicator } from '../page-indicator/drawn-indicator.native'

// The drawn dots need the same responder and reader adjustments as a standalone track.
export const DrawnIndicator = createPageIndicator(useDirection)
