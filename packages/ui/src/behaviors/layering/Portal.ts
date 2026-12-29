import type { ComponentType } from 'react'
import type { PortalProps } from './portal/PortalProps'

export type { PortalProps }

export let Portal: ComponentType<PortalProps>

export function bindBehaviorsLayeringPortal(host: { Portal: typeof Portal }) {
  ;({ Portal } = host)
}
