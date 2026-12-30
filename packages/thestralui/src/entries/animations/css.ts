import { animationPresets } from '@thestralui/ui/styling/motion/index'
import {
  ResetPresence,
  useAnimations,
  usePresence,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} from '../../setup/motion/css-animation-hooks'

// RSC can inspect the presets and style formats while the hooks stay client references.
const driver: import('../../setup/styling/index').AnimationDriverWithAnimatedNumbers<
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

export * from '../../setup/motion/css/extras'
