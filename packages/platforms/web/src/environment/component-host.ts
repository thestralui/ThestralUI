import type { Frames } from '@thestralui/contracts/environment/frames'
import type { getBrowserWindow } from './browserMedia'

// The renderer supplies the live window even when the document has no default view.

export let ThestralUIProvider: Pick<Frames, 'requestFrame' | 'cancelFrame'> & {
  view: typeof getBrowserWindow
}

export function bindWebEnvironmentComponentHost(host: {
  ThestralUIProvider: typeof ThestralUIProvider
}) {
  ;({ ThestralUIProvider } = host)
}
