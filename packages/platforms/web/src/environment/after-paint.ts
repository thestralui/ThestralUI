import { getBrowserWindow } from './browserMedia'
import type { Frames } from '../../../../contracts/src/environment/frames'

// A layout effect can flush passive effects before paint. Wait for the next
// two frames so the browser paints the enter styles before the transition.
export function afterNextPaint(run: () => void): () => void {
  const clock: {
    requestAnimationFrame: Frames['requestFrame']
    cancelAnimationFrame: Frames['cancelFrame']
  } = getBrowserWindow()!
  let frame = clock.requestAnimationFrame(() => {
    frame = clock.requestAnimationFrame(run)
  })
  return () => clock.cancelAnimationFrame(frame)
}
