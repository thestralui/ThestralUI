import { getBrowserWindow } from './browserMedia'
import type { Frames } from '@thestralui/contracts/environment/frames'

// Read the current clock for every request. A renderer can replace its
// scheduler between roots, including during server hydration.
const currentClock = () => getBrowserWindow() ?? globalThis
function request(host: ReturnType<typeof currentClock>, run: (time: number) => void) {
  if (
    typeof host.requestAnimationFrame === 'function' &&
    typeof host.cancelAnimationFrame === 'function'
  )
    return host.requestAnimationFrame(run)
  // Timer handles stay distinguishable if hydration installs a frame clock.
  return -Number(setTimeout(() => run(performance.now())))
}
function cancel(host: ReturnType<typeof currentClock>, id: number) {
  if (id < 0) clearTimeout(-id)
  else host.cancelAnimationFrame(id)
}

export const requestFrame: Frames['requestFrame'] = (run) => request(currentClock(), run)
export const cancelFrame: Frames['cancelFrame'] = (id) => cancel(currentClock(), id)

// Paint the enter styles before starting a CSS transition. Both frames and
// their cleanup must use the same clock, even if a different root takes over.
export function afterNextPaint(run: () => void) {
  const host = currentClock()
  let frame = request(host, () => {
    frame = request(host, run)
  })
  return () => cancel(host, frame)
}
