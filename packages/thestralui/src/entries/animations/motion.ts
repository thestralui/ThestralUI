import { animationPresets } from '@thestralui/ui/styling/motion/index'
import {
  ResetPresence,
  usePresence,
  useAnimations,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
  View,
  Text,
  onMount,
} from '../../setup/motion/motion-animation-hooks'

// Keep preset data available on the server and resolve the driver hooks on the client.
const driver: import('../../setup/styling/index').AnimationDriverWithAnimatedNumbers<
  typeof animationPresets
> = {
  animations: animationPresets,
  avoidReRenders: true,
  inputStyle: 'css',
  outputStyle: 'inline',
  ResetPresence,
  usePresence,
  useAnimations,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
  View,
  Text,
  onMount,
}

export const animationsMotion = driver
export const animations = driver

export * from '../../setup/motion/motion/index'
