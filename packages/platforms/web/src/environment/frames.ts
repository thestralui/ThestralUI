import type { Frames } from '../../../../contracts/src/environment/frames'

export const requestFrame: Frames['requestFrame'] = (callback) =>
  requestAnimationFrame(callback)
export const cancelFrame: Frames['cancelFrame'] = (handle) => cancelAnimationFrame(handle)

export const frames: Frames = {
  requestFrame,
  cancelFrame,
  isVisible: () => typeof document === 'undefined' || !document.hidden,
  subscribeVisibility(listener) {
    if (typeof document === 'undefined') return () => {}
    const page = document
    const changed = () => listener(!page.hidden)
    page.addEventListener('visibilitychange', changed)
    return () => page.removeEventListener('visibilitychange', changed)
  },
}
