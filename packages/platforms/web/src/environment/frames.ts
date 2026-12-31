import type { Frames } from '@thestralui/contracts/environment/frames'

import { requestFrame, cancelFrame } from './component-frames'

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
