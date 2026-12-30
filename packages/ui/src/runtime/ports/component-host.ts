import type { Frames } from '@thestralui/contracts/environment/frames'
import type { Runtime } from '../runtime'

export type ComponentHost = Pick<Frames, 'requestFrame' | 'cancelFrame'> & {
  getOverlayRuntime(): Pick<
    Runtime<unknown>,
    'overlay' | 'systemUi' | 'presentationContext'
  >
}

export let ThestralUIProvider: ComponentHost

export let setupHooks: () => { presentationContext?: object } | undefined

export function bindComponentHost(host: {
  ThestralUIProvider: typeof ThestralUIProvider
  setupHooks: typeof setupHooks
}) {
  ;({ ThestralUIProvider, setupHooks } = host)
}
