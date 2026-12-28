import { resolveTransition as resolve, toCSSTransition } from './transitionRules'
import { setTransitionResolver } from './transitionResolver'

export * from './transitionRules'

// Keep this binding and its registration together so a bundler can omit
// the parser when no driver imports resolveTransition.
export const resolveTransition: typeof resolve = resolve
setTransitionResolver({ resolve: resolveTransition, toCSS: toCSSTransition })
