import { animationPresets } from '@thestralui/ui/styling/motion/index'
import {
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} from '@thestralui/web/animated-number'
import {
  springFromDurationBounce,
  springToLinearEasing,
} from '@thestralui/core/style-grammar/transitions'
import { ResetPresence, usePresence } from 'thestralui/hooks'
import type { AnimationDriverWithAnimatedNumbers } from 'thestralui/styling'
import { transformsToString } from '@thestralui/ui/styling/transformsToString'

// This app has a static dashboard transition and a single spring-driven sheet.
// Use the same solver for the CSS transition and the animated position, so the
// island doesn't need to parse arbitrary transition expressions in the browser.
const quick = animationPresets.quick
const medium = animationPresets.medium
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
