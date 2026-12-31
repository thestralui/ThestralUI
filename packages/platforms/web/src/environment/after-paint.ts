import { requestFrame, cancelFrame } from './component-frames'

// A layout effect can flush passive effects before paint. Wait for the next
// two frames so the browser paints the enter styles before the transition.
export function afterNextPaint(run: () => void): () => void {
  let frame = requestFrame(() => {
    frame = requestFrame(run)
  })
  return () => cancelFrame(frame)
}
