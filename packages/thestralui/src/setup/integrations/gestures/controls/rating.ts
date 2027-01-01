import { setupDragSession } from '../drag'
import { setupRating } from '../rating'

setupDragSession()
setupRating()

export { Rating, type RatingProps } from '@thestralui/ui/components/forms/rating/index'
