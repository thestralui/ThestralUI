import { getBrowserWindow } from './browserMedia'
import type { Frames } from '../../../../contracts/src/environment/frames'

// Read the current clock for every request. A renderer can replace its
// scheduler between roots, including during server hydration.
export const requestFrame: Frames['requestFrame'] = (run) =>
  getBrowserWindow()!.requestAnimationFrame(run)
export const cancelFrame: Frames['cancelFrame'] = (id) =>
  getBrowserWindow()!.cancelAnimationFrame(id)
