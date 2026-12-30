// native stub - animations-motion only works on web (uses framer-motion/motion library)
// on native, use thestralui/animations/rn or thestralui/animations/reanimated

import type { AnimationDriverStub } from '../../styling/index'

// Universal configs may register the web driver before selecting a platform.
export function setupMotion(
  _host: Parameters<typeof import('./createAnimations').setupMotion>[0]
): void {}

let hasWarnedOnce = false

export function createAnimations<A extends Record<string, any>>(
  _animations: A
): AnimationDriverStub<A> {
  if (process.env.NODE_ENV === 'development') {
    if (!hasWarnedOnce) {
      hasWarnedOnce = true
      console.warn(
        '[thestralui/animations/motion] This animation driver only works on web. On native, use thestralui/animations/rn or thestralui/animations/reanimated instead.'
      )
    }
  }

  // return an explicit unsupported driver so config resolution can skip it
  return {
    isStub: true,
    animations: _animations,
    View: undefined as any,
    Text: undefined as any,
  }
}
