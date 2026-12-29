import type { Frames } from '../../../../contracts/src/environment/frames'
import type { Runtime } from '../runtime'

export type ComponentHost = Pick<Frames, 'requestFrame' | 'cancelFrame'> & {
  getOverlayRuntime(): Pick<
    Runtime<unknown>,
    'overlay' | 'systemUi' | 'presentationContext'
  >
}

export const ThestralUIProvider: ComponentHost
export function setupHooks(): { presentationContext?: object } | undefined
