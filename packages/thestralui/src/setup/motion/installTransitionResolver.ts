import {
  resolveTransition,
  toCSSTransition,
} from '@thestralui/core/motion/resolveTransition'
import { setTransitionResolver } from '@thestralui/ui/runtime/transitionResolver'

// Parse transition props only when the app creates an animation driver.
export function installTransitionResolver() {
  setTransitionResolver({ resolve: resolveTransition, toCSS: toCSSTransition })
}
