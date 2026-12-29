import type { getBrowserWindow } from './browserMedia'

// The renderer supplies the live window even when the document has no default view.
export const ThestralUIProvider: { view: typeof getBrowserWindow }
