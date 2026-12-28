import { animationPresets } from '@thestralui/animation-helpers'
import {
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} from '@thestralui/animations-css/animated-number'
import {
  springFromDurationBounce,
  springToLinearEasing,
} from '@thestralui/style-grammar/transitions'
import { ResetPresence, usePresence } from '@thestralui/use-presence'
import type { AnimationDriverWithAnimatedNumbers } from '@thestralui/web'
import { transformsToString } from '@thestralui/web/internal-runtime'

// This app has a static dashboard transition and a single spring-driven sheet.
// Use the same solver for the CSS transition and the animated position, so the
// island doesn't need to parse arbitrary transition expressions in the browser.
const { quick, medium } = animationPresets
const { durationMs, easing } = springToLinearEasing(quick)
export const sheetTransition = `all ${Math.round(durationMs)}ms ${easing}`
export const sheetSpring = { type: 'spring', ...springFromDurationBounce(quick) } as const

export const animationsCSS: AnimationDriverWithAnimatedNumbers<
  Pick<typeof animationPresets, 'quick' | 'medium'>
> = {
  animations: { quick, medium },
  inputStyle: 'css',
  outputStyle: 'css',
  ResetPresence,
  usePresence,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
  useAnimations({ componentState, props, style, styleState }) {
    const transition = styleState?.effectiveTransition ?? props.transition
    if (componentState.unmounted === true || !transition) return null
    if (Array.isArray(style.transform)) {
      style.transform = transformsToString(style.transform)
    }
    style.transition = transition
    return { style, className: componentState.unmounted ? 't_unmounted' : '' }
  },
}
