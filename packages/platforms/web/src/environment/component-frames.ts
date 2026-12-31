import { getBrowserWindow } from './browserMedia'
import type { Frames } from '@thestralui/contracts/environment/frames'

// Read the current clock for every request. A renderer can replace its
// scheduler between roots, including during server hydration.
export const requestFrame: Frames['requestFrame'] = (run) => {
  const host = getBrowserWindow() ?? globalThis
  if (
    typeof host.requestAnimationFrame === 'function' &&
    typeof host.cancelAnimationFrame === 'function'
  )
    return host.requestAnimationFrame(run)
  // Timer handles stay distinguishable if hydration installs a frame clock.
  return -Number(setTimeout(() => run(performance.now())))
}
export const cancelFrame: Frames['cancelFrame'] = (id) => {
  if (id < 0) clearTimeout(-id)
  else (getBrowserWindow() ?? globalThis).cancelAnimationFrame(id)
}
