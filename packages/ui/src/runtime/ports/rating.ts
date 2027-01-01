import type { ComponentType } from 'react'
import type { RatingViewProps } from '@thestralui/contracts/system-ui/rating'

export let ratingView: () => ComponentType<RatingViewProps> | undefined
export function bindRating(view: typeof ratingView) {
  ratingView = view
}
