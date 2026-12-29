import type { Frames } from '../../../../contracts/src/environment/frames'
import type { Runtime } from '../runtime'

export const ThestralUIProvider: Pick<Frames, 'requestFrame' | 'cancelFrame'> & {
  getOverlayRuntime(): Pick<
    Runtime<unknown>,
    'overlay' | 'systemUi' | 'presentationContext'
  >
}
export function setupHooks(): { presentationContext?: object } | undefined
