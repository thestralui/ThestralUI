import { animationPresets } from '@thestralui/animation-helpers'
import {
  ResetPresence,
  useAnimations,
  usePresence,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} from './css-animation-hooks'

// RSC can inspect the presets and style formats while the hooks stay client references.
const driver: import('@thestralui/web').AnimationDriverWithAnimatedNumbers<
  typeof animationPresets
> = {
  animations: animationPresets,
  inputStyle: 'css',
  outputStyle: 'css',
  ResetPresence,
  usePresence,
  useAnimations,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
}

export const animationsCSS = driver
export const animations = driver
