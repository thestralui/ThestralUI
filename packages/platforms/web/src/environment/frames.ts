import type { Frames } from '../../../../contracts/src/environment/frames'

export const frames: Frames = {
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (handle) => cancelAnimationFrame(handle),
  isVisible: () => typeof document === 'undefined' || !document.hidden,
  subscribeVisibility(listener) {
    if (typeof document === 'undefined') return () => {}
    const page = document
    const changed = () => listener(!page.hidden)
    page.addEventListener('visibilitychange', changed)
    return () => page.removeEventListener('visibilitychange', changed)
  },
}
