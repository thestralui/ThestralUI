import type { Frames } from '../../../../contracts/src/environment/frames'
import type { getBrowserWindow } from './browserMedia'

// The renderer supplies the live window even when the document has no default view.
export const ThestralUIProvider: { view: typeof getBrowserWindow }

export function createFrontendViews(
  kind: 'host'
): Pick<Frames, 'requestFrame' | 'cancelFrame'> & { view: typeof getBrowserWindow }
