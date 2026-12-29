import { getBrowserWindow } from './browserMedia'
import type { Frames } from '../../../../contracts/src/environment/frames'

// A layout effect can flush passive effects before paint. Wait for the next
// two frames so the browser paints the enter styles before the transition.
export function afterPaint(
  request: Frames['requestFrame'],
  cancel: Frames['cancelFrame'],
  run: () => void
): () => void {
  let frame = request(() => {
    frame = request(run)
  })
  return () => cancel(frame)
}

export function afterNextPaint(run: () => void) {
  const win = getBrowserWindow()!
  return afterPaint(
    win.requestAnimationFrame.bind(win),
    win.cancelAnimationFrame.bind(win),
    run
  )
}
