import { shouldRenderNativePlatform } from '@thestralui/web'
import type { CardProps } from './Card'
import type { SurfaceCardProps } from './surface'

// Only hand off complete card styles. A transparent well, an interactive
// surface or a combined outline and shadow needs the caller's own facets.
export function getSurfaceCardProps({
  native,
  filled,
  rounded,
  elevated,
  outlined,
  interactive,
  ...frame
}: SurfaceCardProps): CardProps | null {
  if (
    filled !== true ||
    !rounded ||
    interactive ||
    (elevated != null && typeof elevated !== 'boolean') ||
    (outlined != null && typeof outlined !== 'boolean') ||
    (elevated && outlined) ||
    frame.asChild ||
    frame.render ||
    !shouldRenderNativePlatform(native)
  )
    return null
  const variant = elevated ? 'elevated' : outlined ? 'outlined' : 'filled'
  return { ...frame, native, variant }
}
