import { surfaceFills } from '../../../runtime/ports/material-surface'
import {
  getNativeCapabilities,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import type { CardProps } from './card.parts'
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

// A square Material Surface has neither the Card shape nor its container tint.
// Preserve the generic facets for composed, interactive or custom renderers.
export function getSurfaceFill(
  props: SurfaceCardProps
): `${string} dark:${string}` | undefined {
  if (
    !props.native ||
    props.filled !== true ||
    props.rounded ||
    props.interactive ||
    props.elevated ||
    props.outlined ||
    props.asChild ||
    props.render ||
    shouldRenderNativePlatform(props.native) !== 'android'
  )
    return
  return surfaceFills(getNativeCapabilities().modules.ThestralMaterialControls)
}
