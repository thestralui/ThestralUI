import type { ComponentType } from 'react'
import type { PortalProps } from './portal/PortalProps'

export type { PortalProps }

function missingPortal(): never {
  throw Error('Use thestralui/styling')
}

export let Portal: ComponentType<PortalProps> = missingPortal

export function bindBehaviorsLayeringPortal(host: { Portal: typeof Portal }) {
  ;({ Portal } = host)
}
