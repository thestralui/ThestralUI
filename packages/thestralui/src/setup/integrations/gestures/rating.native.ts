import type { RatingViewProps } from '@thestralui/contracts/system-ui/rating'
import { bindRating } from '@thestralui/ui/runtime/ports/rating'
import { featureView } from './view.native'

export function setupRating() {
  bindRating(
    featureView<RatingViewProps>('Rating', 'ThestralRating', 'MaterialRatingView')
  )
}
