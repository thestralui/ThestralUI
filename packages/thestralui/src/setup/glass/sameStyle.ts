'use client'

export { Glass } from '@thestralui/ui/components/surfaces/glass/glass.parts'
import {
  GlassBackdrop as Backdrop,
  type GlassBackdropProps,
} from '@thestralui/ui/components/surfaces/glass/glass-backdrop'
export function GlassBackdrop(props: GlassBackdropProps) {
  return Backdrop(props)
}
export { GlassButton } from '@thestralui/ui/components/actions/button/glass-button'
export {
  ContextMenu,
  EditMenu,
} from '@thestralui/ui/components/overlays/menu/interaction-menu'
export {
  PullDownButton,
  PopUpButton,
} from '@thestralui/ui/components/overlays/menu/menu-buttons'
export { PageIndicator } from '@thestralui/ui/components/navigation/page-indicator/page-indicator.parts'
export { ActionPresentationProvider } from '@thestralui/ui/components/overlays/presentation/presentations'
export { useActionPresentation } from '@thestralui/ui/components/overlays/presentation/presentation-context'
export type { PresentationActions } from '@thestralui/ui/components/overlays/presentation/presentation-types'
export { Map } from '@thestralui/ui/components/actions/system-service-button/system-services'

// Shared application setup can also run during compiler evaluation and on web.
export function setupSameStyleGlass() {}
