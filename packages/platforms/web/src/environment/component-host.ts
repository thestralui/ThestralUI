import type { Frames } from '@thestralui/contracts/environment/frames'
import type { getBrowserWindow } from './browserMedia'

// The renderer supplies the live window even when the document has no default view.

export let ThestralUIProvider: { view: typeof getBrowserWindow }

export let createFrontendViews: (
  kind: 'host'
) => Pick<Frames, 'requestFrame' | 'cancelFrame'> & { view: typeof getBrowserWindow }

export function bindWebEnvironmentComponentHost(host: {
  ThestralUIProvider: typeof ThestralUIProvider
  createFrontendViews: typeof createFrontendViews
}) {
  ;({ ThestralUIProvider, createFrontendViews } = host)
}
