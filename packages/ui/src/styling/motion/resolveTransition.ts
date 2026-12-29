import {
  resolveTransition as resolve,
  toCSSTransition,
} from '@thestralui/core/motion/resolveTransition'
import { setTransitionResolver } from '../../runtime/transitionResolver'

export * from '@thestralui/core/motion/resolveTransition'

// Keep this binding and its registration together so a bundler can omit
// the parser when no driver imports resolveTransition.
export const resolveTransition: typeof resolve = resolve
setTransitionResolver({ resolve: resolveTransition, toCSS: toCSSTransition })
